import type { ClientSession } from 'mongoose';
import Profile, { type ProfileSchemaType } from '@/models/profileModel';
import AppError from '@/utils/appError';
import { ProfileLean } from '@/types/profile';

class ProfileService {
  async getByUserLean (userId: string): Promise<ProfileLean> {
    const profile = await Profile.findOne({ user: userId }).select('-__v').lean();
    if (!profile) {
      throw new AppError(404, 'Profile not found.');
    }

    return profile;
  }

  async createOnSignup (userId: string, session: ClientSession): Promise<ProfileSchemaType> {
    try {
      const [profile] = await Profile.create([{ user: userId }], { session });
      if (!profile) {
        throw new AppError(500, 'Profile creation returned no document.');
      }

      return profile;
    } catch {
      throw new AppError(500, 'Profile creation failed.');
    }
  }
}

export default ProfileService;