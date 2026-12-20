// Entity types (loose where the shape is data-driven). Mirrors data/seed/*.json.
export type Role = 'student' | 'mentor' | 'recruiter' | 'college_admin' | 'placement_officer';
export type Obj = Record<string, any>;
export interface Rec { id: string; [k: string]: any }
export interface User extends Rec {
  email: string; name: string; role: Role; passwordHash: string; status: 'active' | 'disabled';
  avatarColor: string; mentorStatus: 'none' | 'pending' | 'approved'; createdAt: string; lastLoginAt?: string;
}
export interface PublicUser { id: string; email: string; name: string; role: Role; avatarColor: string; mentorStatus: string }
export interface AuthedUser { id: string; email: string; name: string; role: Role; sessionId: string }
// eslint-disable-next-line @typescript-eslint/no-namespace
declare global { namespace Express { interface Request { user?: AuthedUser } } }
