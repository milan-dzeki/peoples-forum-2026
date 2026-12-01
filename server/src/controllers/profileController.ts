import type { Response } from 'express';
import type { RequestWithUserId } from '@/types/request';
import type { FileWithPath } from '@/types/common';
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

  update = catchAsync (async (
    request: RequestWithUserId,
    response: Response
  ) => {
    const userId = request.userId;

    const fields = request.fields;
    const bannerImageFile = request.files?.bannerImageFile as FileWithPath | undefined;

    const updated = await this.profileService.update({
      userId,
      fields,
      bannerImageFile
    });

    return response.status(200).json({
      status: 'success',
      message: 'Profile updated successfully.',
      data: { profile: updated }
    });
  });

  updateDescription = catchAsync (async (
    request: RequestWithUserId,
    response: Response
  ) => {
    const userId = request.userId;
    const newDescription = request.body?.description ?? '';

    const updatedDescription = await this.profileService.updateDescription(
      userId,
      newDescription
    );

    return response.status(200).json({
      status: 'success',
      message: 'Profile description updated successfully.',
      data: { description: updatedDescription }
    });
  });
}

export default ProfileController;