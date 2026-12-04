import type { BlockedUsersParams } from '@/types/services/blockedUsersService';
import type { UserMinimal } from '@/types/user';
import BlockedUsers from '@/models/users/blockedUsersModel';
import {
  BLOCKED_USERS_FIELD_NAMES,
  BLOCK_RELATION,
  type BlockRelation
} from '@/constants/blockedUsers';
import { USER_FIELD_NAMES, USER_MINIMAL_SELECT } from '@/constants/users';
import AppError from '@/utils/appError';
import UsersService from './usersService';

const { DEACTIVATED } = USER_FIELD_NAMES;
const { BLOCKER, BLOCKED, PAIR_KEY } = BLOCKED_USERS_FIELD_NAMES;

class BlockedUsersService {
  constructor (private readonly usersService: UsersService) {}

  async getBlockRelation (
    { loggedUserId, otherUserId }: {
      loggedUserId: string;
      otherUserId: string;
    }
  ): Promise<BlockRelation> {
    if (loggedUserId === otherUserId) {
      throw new AppError(400, 'Can not block / unblock oneself.');
    }

    await this.usersService.exists(otherUserId, { [DEACTIVATED]: false });

    const blockRelation = await BlockedUsers.findOne({
      [PAIR_KEY]: [loggedUserId, otherUserId].sort().join(':')
    })
    .lean();

    if (!blockRelation) {
      return BLOCK_RELATION.NONE;
    }

    return blockRelation.blocker.toString() === loggedUserId
      ? BLOCK_RELATION.BLOCKED_USER
      : BLOCK_RELATION.BLOCKED_BY_USER;
  }

  async getBlockList (userId: string): Promise<UserMinimal[]> {
    const blockList = await BlockedUsers
      .find({ [BLOCKER]: userId })
      .select(BLOCKED)
      .populate(BLOCKED, USER_MINIMAL_SELECT);

    const blockedIds = blockList.length > 0
      ? blockList.map((item) => item[BLOCKED]._id.toString())
      : [];
    
    const deactivatedBlockedIds = await this.usersService.getDeactivatedIds(blockedIds);

    const filtered = blockList
      .map((item) => (item[BLOCKED]))
      .filter((item) => !deactivatedBlockedIds.includes(item._id.toString()));

    return filtered as unknown as UserMinimal[];
  }

  async block ({ loggedUserId, otherUserId }: BlockedUsersParams): Promise<string> {
    if (!otherUserId || typeof otherUserId !== 'string') {
      throw new AppError(422, 'Invalid user id provided.');
    }

    const blockRelation = await this.getBlockRelation({ loggedUserId, otherUserId });

    if (blockRelation === BLOCK_RELATION.BLOCKED_USER) {
      throw new AppError(400, 'You have already blocked this user.');
    }

    if (blockRelation === BLOCK_RELATION.BLOCKED_BY_USER) {
      throw new AppError(400, 'User you are trying to block is not found.');
    }

    const block = await BlockedUsers.create({
      blocker: loggedUserId,
      blocked: otherUserId
    });

    return block.blocked.toString();
  }

  async unblock ({ loggedUserId, otherUserId }: BlockedUsersParams): Promise<void> {
    if (!otherUserId || typeof otherUserId !== 'string') {
      throw new AppError(422, 'Invalid user id provided.');
    }

    const blockRelation = await this.getBlockRelation({ loggedUserId, otherUserId });

    if (blockRelation === BLOCK_RELATION.NONE) {
      throw new AppError(400, 'You have not blocked this user.');
    }

    if (blockRelation === BLOCK_RELATION.BLOCKED_BY_USER) {
      throw new AppError(400, 'User you are trying to unblock is not found.');
    }

    await BlockedUsers.deleteMany({
      blocker: loggedUserId,
      blocked: otherUserId
    });
  }
}

export default BlockedUsersService;