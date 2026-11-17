import type { ClientSession } from 'mongoose';
import Profile, { type ProfileSchemaType } from '@/models/profileModel';
import AppError from '@/utils/appError';

class ProfileService {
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