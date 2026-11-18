import type { Response } from 'express';
import type { RequestWithUserId } from '@/types/request';
import catchAsync from '@/utils/catchAsync';
import ProfileService from '@/services/profileService';

class ProfileController {
  constructor (private readonly profileService: ProfileService) {}

  getMeProfile = catchAsync (async (
    request: RequestWithUserId,
    response: Response
  ) => {
    const userId = request.userId;
    const profile = await this.profileService.getByUserLean(userId);

    return response.status(200).json({
      status: 'success',
      data: { profile }
    });
  });
}

export default ProfileController;