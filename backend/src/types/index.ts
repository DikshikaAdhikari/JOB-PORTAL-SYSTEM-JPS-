import { Request } from "express";
 
export type Role = "CANDIDATE" | "RECRUITER" | "ADMIN";
export type UserStatus = "ACTIVE" | "INACTIVE" | "BANNED";
export type JobStatus = "DRAFT" | "OPEN" | "CLOSED" | "PENDING" | "SUSPENDED";
export type ApplicationStatus = "PENDING" | "REVIEWED" | "SHORTLISTED" | "ACCEPTED" | "REJECTED";
 
export interface TokenPayload {
  id: string;
  email: string;
  role: Role;
}
 
export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}
 
