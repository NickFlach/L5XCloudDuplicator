import { 
  l5xFiles, 
  devices, 
  chatMessages, 
  processingJobs,
  type L5XFile, 
  type InsertL5XFile,
  type Device,
  type InsertDevice,
  type ChatMessage,
  type InsertChatMessage,
  type ProcessingJob,
  type InsertProcessingJob
} from "@shared/schema";

export interface IStorage {
  // L5X File operations
  createL5XFile(file: InsertL5XFile): Promise<L5XFile>;
  getL5XFile(id: number): Promise<L5XFile | undefined>;
  getL5XFilesByProject(projectId: string): Promise<L5XFile[]>;
  updateL5XFileValidation(id: number, isValid: boolean, errors?: string[]): Promise<void>;

  // Device operations
  createDevice(device: InsertDevice): Promise<Device>;
  getDevicesByProject(projectId: string): Promise<Device[]>;
  updateDevice(id: number, updates: Partial<InsertDevice>): Promise<Device | undefined>;
  deleteDevice(id: number): Promise<boolean>;
  bulkCreateDevices(devices: InsertDevice[]): Promise<Device[]>;

  // Chat operations
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  getChatHistory(sessionId: string, limit?: number): Promise<ChatMessage[]>;

  // Processing job operations
  createProcessingJob(job: InsertProcessingJob): Promise<ProcessingJob>;
  getProcessingJob(id: number): Promise<ProcessingJob | undefined>;
  updateProcessingJobStatus(id: number, status: string, progress?: number, errorMessage?: string): Promise<void>;
  completeProcessingJob(id: number, resultFileUrl: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private l5xFiles: Map<number, L5XFile>;
  private devices: Map<number, Device>;
  private chatMessages: Map<number, ChatMessage>;
  private processingJobs: Map<number, ProcessingJob>;
  private currentId: number;

  constructor() {
    this.l5xFiles = new Map();
    this.devices = new Map();
    this.chatMessages = new Map();
    this.processingJobs = new Map();
    this.currentId = 1;
  }

  async createL5XFile(insertFile: InsertL5XFile): Promise<L5XFile> {
    const id = this.currentId++;
    const file: L5XFile = {
      ...insertFile,
      id,
      uploadedAt: new Date(),
    };
    this.l5xFiles.set(id, file);
    return file;
  }

  async getL5XFile(id: number): Promise<L5XFile | undefined> {
    return this.l5xFiles.get(id);
  }

  async getL5XFilesByProject(projectId: string): Promise<L5XFile[]> {
    return Array.from(this.l5xFiles.values());
  }

  async updateL5XFileValidation(id: number, isValid: boolean, errors?: string[]): Promise<void> {
    const file = this.l5xFiles.get(id);
    if (file) {
      file.isValid = isValid;
      file.validationErrors = errors;
      this.l5xFiles.set(id, file);
    }
  }

  async createDevice(insertDevice: InsertDevice): Promise<Device> {
    const id = this.currentId++;
    const device: Device = {
      ...insertDevice,
      id,
      createdAt: new Date(),
    };
    this.devices.set(id, device);
    return device;
  }

  async getDevicesByProject(projectId: string): Promise<Device[]> {
    return Array.from(this.devices.values()).filter(
      device => device.projectId === projectId
    );
  }

  async updateDevice(id: number, updates: Partial<InsertDevice>): Promise<Device | undefined> {
    const device = this.devices.get(id);
    if (device) {
      const updatedDevice = { ...device, ...updates };
      this.devices.set(id, updatedDevice);
      return updatedDevice;
    }
    return undefined;
  }

  async deleteDevice(id: number): Promise<boolean> {
    return this.devices.delete(id);
  }

  async bulkCreateDevices(insertDevices: InsertDevice[]): Promise<Device[]> {
    const devices: Device[] = [];
    for (const insertDevice of insertDevices) {
      const device = await this.createDevice(insertDevice);
      devices.push(device);
    }
    return devices;
  }

  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const id = this.currentId++;
    const message: ChatMessage = {
      ...insertMessage,
      id,
      timestamp: new Date(),
    };
    this.chatMessages.set(id, message);
    return message;
  }

  async getChatHistory(sessionId: string, limit: number = 50): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values())
      .filter(message => message.sessionId === sessionId)
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
      .slice(-limit);
  }

  async createProcessingJob(insertJob: InsertProcessingJob): Promise<ProcessingJob> {
    const id = this.currentId++;
    const job: ProcessingJob = {
      ...insertJob,
      id,
      createdAt: new Date(),
      completedAt: null,
    };
    this.processingJobs.set(id, job);
    return job;
  }

  async getProcessingJob(id: number): Promise<ProcessingJob | undefined> {
    return this.processingJobs.get(id);
  }

  async updateProcessingJobStatus(id: number, status: string, progress?: number, errorMessage?: string): Promise<void> {
    const job = this.processingJobs.get(id);
    if (job) {
      job.status = status;
      if (progress !== undefined) job.progress = progress;
      if (errorMessage) job.errorMessage = errorMessage;
      this.processingJobs.set(id, job);
    }
  }

  async completeProcessingJob(id: number, resultFileUrl: string): Promise<void> {
    const job = this.processingJobs.get(id);
    if (job) {
      job.status = "completed";
      job.progress = 100;
      job.resultFileUrl = resultFileUrl;
      job.completedAt = new Date();
      this.processingJobs.set(id, job);
    }
  }
}

export const storage = new MemStorage();
