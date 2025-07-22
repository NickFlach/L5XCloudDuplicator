import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { z } from "zod";
import { storage } from "./storage";
import { l5xParser } from "./services/l5x-parser";
import { anthropicService } from "./services/anthropic";
import { 
  insertL5XFileSchema, 
  insertDeviceSchema, 
  insertChatMessageSchema,
  insertProcessingJobSchema 
} from "../shared/schema";

// Extend Request interface for multer
interface MulterRequest extends Request {
  file?: {
    fieldname: string;
    originalname: string;
    encoding: string;
    mimetype: string;
    size: number;
    buffer: Buffer;
  };
}

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
  fileFilter: (req: any, file: any, cb: any) => {
    if (file.originalname.toLowerCase().endsWith('.l5x')) {
      cb(null, true);
    } else {
      cb(new Error('Only L5X files are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Upload L5X file
  app.post("/api/l5x/upload", upload.single('file'), async (req: MulterRequest, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const xmlContent = req.file.buffer.toString('utf-8');
      
      // Validate the L5X file
      const validation = await l5xParser.validateL5XFile(xmlContent);
      
      const l5xFile = await storage.createL5XFile({
        filename: `${Date.now()}_${req.file.originalname}`,
        originalName: req.file.originalname,
        fileSize: req.file.size,
        isValid: validation.isValid,
        validationErrors: validation.errors.length > 0 ? validation.errors : undefined,
        xmlContent
      });

      res.json({
        file: l5xFile,
        validation
      });
    } catch (error: any) {
      console.error('L5X upload error:', error);
      res.status(500).json({ message: error?.message || "Upload failed" });
    }
  });

  // Get L5X file analysis
  app.get("/api/l5x/:id/analysis", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const file = await storage.getL5XFile(id);
      
      if (!file) {
        return res.status(404).json({ message: "File not found" });
      }

      const structure = await l5xParser.parseL5XStructure(file.xmlContent);
      const aiAnalysis = await anthropicService.analyzeL5XFile(file.xmlContent);
      
      res.json({
        structure,
        aiAnalysis
      });
    } catch (error: any) {
      console.error('L5X analysis error:', error);
      res.status(500).json({ message: error?.message || "Analysis failed" });
    }
  });

  // Device management endpoints
  app.get("/api/devices", async (req, res) => {
    try {
      const projectId = req.query.projectId as string || "default";
      const devices = await storage.getDevicesByProject(projectId);
      res.json(devices);
    } catch (error: any) {
      console.error('Get devices error:', error);
      res.status(500).json({ message: error?.message || "Failed to get devices" });
    }
  });

  app.post("/api/devices", async (req, res) => {
    try {
      const deviceData = insertDeviceSchema.parse(req.body);
      const device = await storage.createDevice(deviceData);
      res.json(device);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid device data", errors: error.errors });
      }
      console.error('Create device error:', error);
      res.status(500).json({ message: (error as any)?.message || "Failed to create device" });
    }
  });

  app.put("/api/devices/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = insertDeviceSchema.partial().parse(req.body);
      const device = await storage.updateDevice(id, updates);
      
      if (!device) {
        return res.status(404).json({ message: "Device not found" });
      }
      
      res.json(device);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid device data", errors: error.errors });
      }
      console.error('Update device error:', error);
      res.status(500).json({ message: (error as any)?.message || "Failed to update device" });
    }
  });

  app.delete("/api/devices/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteDevice(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Device not found" });
      }
      
      res.json({ success: true });
    } catch (error: any) {
      console.error('Delete device error:', error);
      res.status(500).json({ message: error?.message || "Failed to delete device" });
    }
  });

  // Bulk import devices from CSV
  app.post("/api/devices/import", async (req, res) => {
    try {
      const schema = z.object({
        projectId: z.string(),
        devices: z.array(insertDeviceSchema)
      });
      
      const { projectId, devices: deviceList } = schema.parse(req.body);
      const devices = await storage.bulkCreateDevices(deviceList);
      
      res.json(devices);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid import data", errors: error.errors });
      }
      console.error('Import devices error:', error);
      res.status(500).json({ message: (error as any)?.message || "Failed to import devices" });
    }
  });

  // AI Chat endpoints
  app.get("/api/chat/:sessionId", async (req, res) => {
    try {
      const sessionId = req.params.sessionId;
      const messages = await storage.getChatHistory(sessionId);
      res.json(messages);
    } catch (error: any) {
      console.error('Get chat history error:', error);
      res.status(500).json({ message: error?.message || "Failed to get chat history" });
    }
  });

  app.post("/api/chat/:sessionId", async (req, res) => {
    try {
      const sessionId = req.params.sessionId;
      const schema = z.object({
        content: z.string().min(1),
        role: z.literal('user')
      });
      
      const { content } = schema.parse(req.body);
      
      // Save user message
      await storage.createChatMessage({
        sessionId,
        role: 'user',
        content
      });

      // Get chat history for context
      const history = await storage.getChatHistory(sessionId, 10);
      const chatHistory = history.map(msg => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content
      }));

      // Get AI response
      const aiResponse = await anthropicService.sendChatMessage(content, chatHistory);
      
      // Save AI message
      const aiMessage = await storage.createChatMessage({
        sessionId,
        role: 'assistant',
        content: aiResponse.content
      });

      res.json(aiMessage);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid message data", errors: error.errors });
      }
      console.error('Chat error:', error);
      res.status(500).json({ message: (error as any)?.message || "Chat failed" });
    }
  });

  // Processing and export endpoints
  app.post("/api/process", async (req, res) => {
    try {
      const schema = z.object({
        projectId: z.string(),
        l5xFileId: z.number(),
        exportOptions: z.object({
          includeDescriptions: z.boolean(),
          generateDocumentation: z.boolean(),
          createBackup: z.boolean()
        })
      });

      const { projectId, l5xFileId, exportOptions } = schema.parse(req.body);
      
      const job = await storage.createProcessingJob({
        projectId,
        l5xFileId,
        status: "pending",
        progress: 0,
        exportOptions
      });

      // Start processing asynchronously
      processL5XDuplication(job.id, projectId, l5xFileId, exportOptions);
      
      res.json(job);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid processing data", errors: error.errors });
      }
      console.error('Process start error:', error);
      res.status(500).json({ message: (error as any)?.message || "Processing failed" });
    }
  });

  app.get("/api/process/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const job = await storage.getProcessingJob(id);
      
      if (!job) {
        return res.status(404).json({ message: "Processing job not found" });
      }
      
      res.json(job);
    } catch (error: any) {
      console.error('Get process status error:', error);
      res.status(500).json({ message: error?.message || "Failed to get process status" });
    }
  });

  // Tag name suggestions
  app.post("/api/suggest-tag", async (req, res) => {
    try {
      const schema = z.object({
        deviceType: z.string(),
        description: z.string()
      });

      const { deviceType, description } = schema.parse(req.body);
      const suggestions = await anthropicService.suggestTagNaming(deviceType, description);
      
      res.json({ suggestions });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid suggestion request", errors: error.errors });
      }
      console.error('Tag suggestion error:', error);
      res.status(500).json({ message: (error as any)?.message || "Tag suggestion failed" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Async processing function
async function processL5XDuplication(
  jobId: number, 
  projectId: string, 
  l5xFileId: number, 
  exportOptions: any
) {
  try {
    await storage.updateProcessingJobStatus(jobId, "processing", 10);
    
    // Get L5X file
    const l5xFile = await storage.getL5XFile(l5xFileId);
    if (!l5xFile) {
      throw new Error("L5X file not found");
    }
    
    await storage.updateProcessingJobStatus(jobId, "processing", 30);
    
    // Get devices for the project
    const devices = await storage.getDevicesByProject(projectId);
    
    await storage.updateProcessingJobStatus(jobId, "processing", 50);
    
    // Duplicate the logic
    const duplicatedXml = await l5xParser.duplicateL5XLogic(
      l5xFile.xmlContent,
      devices,
      exportOptions
    );
    
    await storage.updateProcessingJobStatus(jobId, "processing", 80);
    
    // In a real implementation, you would save the file to a proper file storage
    // For now, we'll create a data URL
    const fileUrl = `data:application/xml;base64,${Buffer.from(duplicatedXml).toString('base64')}`;
    
    await storage.updateProcessingJobStatus(jobId, "processing", 100);
    await storage.completeProcessingJob(jobId, fileUrl);
    
  } catch (error: any) {
    console.error('Processing error:', error);
    await storage.updateProcessingJobStatus(jobId, "failed", undefined, error?.message || "Processing failed");
  }
}
