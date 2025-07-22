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

import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export class DatabaseStorage implements IStorage {
  async createL5XFile(insertFile: InsertL5XFile): Promise<L5XFile> {
    const [file] = await db.insert(l5xFiles).values(insertFile).returning();
    return file;
  }

  async getL5XFile(id: number): Promise<L5XFile | undefined> {
    const [file] = await db.select().from(l5xFiles).where(eq(l5xFiles.id, id));
    return file || undefined;
  }

  async getL5XFilesByProject(projectId: string): Promise<L5XFile[]> {
    // For now, return all files since we don't have a direct projectId in l5xFiles
    // In a real implementation, you might filter by devices that belong to the project
    return await db.select().from(l5xFiles);
  }

  async updateL5XFileValidation(id: number, isValid: boolean, errors?: string[]): Promise<void> {
    await db
      .update(l5xFiles)
      .set({ 
        isValid, 
        validationErrors: errors || null
      })
      .where(eq(l5xFiles.id, id));
  }

  async createDevice(insertDevice: InsertDevice): Promise<Device> {
    const [device] = await db.insert(devices).values(insertDevice).returning();
    return device;
  }

  async getDevicesByProject(projectId: string): Promise<Device[]> {
    return await db
      .select()
      .from(devices)
      .where(eq(devices.projectId, projectId));
  }

  async updateDevice(id: number, updates: Partial<InsertDevice>): Promise<Device | undefined> {
    const [device] = await db
      .update(devices)
      .set(updates)
      .where(eq(devices.id, id))
      .returning();
    return device || undefined;
  }

  async deleteDevice(id: number): Promise<boolean> {
    const result = await db.delete(devices).where(eq(devices.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async bulkCreateDevices(insertDevices: InsertDevice[]): Promise<Device[]> {
    if (insertDevices.length === 0) return [];
    
    const createdDevices = await db
      .insert(devices)
      .values(insertDevices)
      .returning();
    return createdDevices;
  }

  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const [message] = await db
      .insert(chatMessages)
      .values(insertMessage)
      .returning();
    return message;
  }

  async getChatHistory(sessionId: string, limit: number = 50): Promise<ChatMessage[]> {
    return await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.sessionId, sessionId))
      .orderBy(desc(chatMessages.timestamp))
      .limit(limit);
  }

  async createProcessingJob(insertJob: InsertProcessingJob): Promise<ProcessingJob> {
    const [job] = await db
      .insert(processingJobs)
      .values(insertJob)
      .returning();
    return job;
  }

  async getProcessingJob(id: number): Promise<ProcessingJob | undefined> {
    const [job] = await db
      .select()
      .from(processingJobs)
      .where(eq(processingJobs.id, id));
    return job || undefined;
  }

  async updateProcessingJobStatus(id: number, status: string, progress?: number, errorMessage?: string): Promise<void> {
    const updates: any = { status };
    if (progress !== undefined) updates.progress = progress;
    if (errorMessage !== undefined) updates.errorMessage = errorMessage;
    
    await db
      .update(processingJobs)
      .set(updates)
      .where(eq(processingJobs.id, id));
  }

  async completeProcessingJob(id: number, resultFileUrl: string): Promise<void> {
    await db
      .update(processingJobs)
      .set({
        status: "completed",
        progress: 100,
        resultFileUrl,
        completedAt: new Date(),
      })
      .where(eq(processingJobs.id, id));
  }
}

export const storage = new DatabaseStorage();
