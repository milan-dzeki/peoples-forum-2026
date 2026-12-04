import type { Response } from 'express';
import type { RequestWithUserId } from '@/types/request';
import BlockedUsersService from '@/services/blockedUsersService';
import catchAsync from '@/utils/catchAsync';

class BlockedUsersController {
  constructor (private readonly blockedUsersService: BlockedUsersService) {}

  get = catchAsync (async (
    request: RequestWithUserId,
    response: Response
  ) => {
    const userId = request.userId;

    const blockedUsers = await this.blockedUsersService.getBlockList(userId);

    return response.status(201).json({
      status: 'success',
      data: { blockedUsers }
    });
  });

  block = catchAsync (async (
    request: RequestWithUserId,
    response: Response
  ) => {
    const userId = request.userId;
    const otherUserId = request.body?.targetUserId;

    const blockedId = await this.blockedUsersService.block({
      loggedUserId: userId,
      otherUserId
    });

    return response.status(201).json({
      status: 'success',
      message: 'User blocked successfully.',
      data: { blockedId }
    });
  });

  unblock = catchAsync (async (
    request: RequestWithUserId,
    response: Response
  ) => {
    const userId = request.userId;
    const otherUserId = request.params?.targetUserId;

    await this.blockedUsersService.unblock({
      loggedUserId: userId,
      otherUserId
    });

    return response.status(204).json({
      status: 'success',
      message: 'User unblocked successfully.'
    });
  });
}

export default BlockedUsersController;