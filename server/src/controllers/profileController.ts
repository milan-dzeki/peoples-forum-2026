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

  updateBannerImage = catchAsync (async (
    request: RequestWithUserId,
    response: Response
  ) => {
    const userId = request.userId;
    const bannerImageFile = request.files?.bannerImageFile as FileWithPath | undefined;

    const newBannerImageUrl = await this.profileService.updateBannerImage(
      userId,
      bannerImageFile
    );

    return response.status(200).json({
      status: 'success',
      message: 'Profile banner image updated successfully.',
      data: { bannerImageUrl: newBannerImageUrl }
    });
  });

  removeBannerImage = catchAsync (async (
    request: RequestWithUserId,
    response: Response
  ) => {
    const userId = request.userId;

    await this.profileService.removeBannerImage(userId);

    return response.status(204).json({
      status: 'success',
      message: 'Profile banner image removed successfully.'
    });
  });

  updateOccupation = catchAsync (async (
    request: RequestWithUserId,
    response: Response
  ) => {
    const userId = request.userId;
    const newOccupation = request.body?.occupation ?? '';

    const updatedDescription = await this.profileService.updateOccupation(
      userId,
      newOccupation
    );

    return response.status(200).json({
      status: 'success',
      message: 'Profile occupation updated successfully.',
      data: { occupation: updatedDescription }
    });
  });

  addHobbies = catchAsync (async (
    request: RequestWithUserId,
    response: Response
  ) => {
    const userId = request.userId;
    const newHobbies = request.body?.hobbies;

    const updatedHobbies = await this.profileService.addHobbies(
      userId,
      newHobbies
    );

    return response.status(200).json({
      status: 'success',
      message: 'Hobbies added successfully.',
      data: { hobbies: updatedHobbies }
    });
  });

  removeHobbies = catchAsync (async (
    request: RequestWithUserId,
    response: Response
  ) => {
    const userId = request.userId;
    const hobbiesToRemove = request.body?.hobbiesToRemove;

    await this.profileService.removeHobbies(
      userId,
      hobbiesToRemove
    );

    return response.status(204).json({
      status: 'success',
      message: 'Hobbies removed successfully.'
    });
  });

  updateHobbies = catchAsync (async (
    request: RequestWithUserId,
    response: Response
  ) => {
    const userId = request.userId;
    const newHobbies = request.body?.hobbies;

    const updatedHobbies = await this.profileService.updateHobbies(
      userId,
      newHobbies
    );

    return response.status(200).json({
      status: 'success',
      message: 'Hobbies updated successfully.',
      data: { hobbies: updatedHobbies }
    });
  });

  updateLocation = catchAsync (async (
    request: RequestWithUserId,
    response: Response
  ) => {
    const userId = request.userId;

    const country = request.body?.country;
    const state = request.body?.state;
    const city = request.body?.city;

    const updated = await this.profileService.updateLocation(
      userId,
      { country, state, city }
    );

    return response.status(200).json({
      status: 'success',
      message: 'Location updated successfully.',
      data: updated
    });
  });
}

export default ProfileController;