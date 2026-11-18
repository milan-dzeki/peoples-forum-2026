import { Types } from 'mongoose';
import type { ProfileType } from '@/models/profileModel';

export type ProfileLean = ProfileType & {
  _id: Types.ObjectId;
};