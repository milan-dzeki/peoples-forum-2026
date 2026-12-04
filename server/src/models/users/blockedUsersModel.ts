
import {
  Schema,
  Types,
  models,
  model,
  type HydratedDocument,
  type InferSchemaType,
  type Model
} from 'mongoose';
import DATABASE_MODEL_NAMES from '@/constants/databaseModels';
import { BLOCKED_USERS_FIELD_NAMES } from '@/constants/blockedUsers';

const { USER, BLOCKED_USERS } = DATABASE_MODEL_NAMES;
const {
  BLOCKER,
  BLOCKED,
  PAIR_KEY
} = BLOCKED_USERS_FIELD_NAMES;

const createPairKey = (userA: Types.ObjectId, userB: Types.ObjectId): string => {
  return [userA.toString(), userB.toString()].sort().join(':');
};

const blockedUsersSchema = new Schema({
  [BLOCKER]: {
    type: Schema.Types.ObjectId,
    ref: USER,
    required: true
  },
  [BLOCKED]: {
    type: Schema.Types.ObjectId,
    ref: USER,
    required: true,
    validate: {
      validator: function (
        this: { [BLOCKER]: Types.ObjectId },
        blockedId: Types.ObjectId
      ) {
        return !blockedId.equals(this[BLOCKER]);
      },
      message: 'Users cannot block themselves'
    }
  },
  [PAIR_KEY]: {
    type: String,
    required: true,
    immutable: true
  }
}, { timestamps: true });

// Generate pairKey automatically before validation.
blockedUsersSchema.pre('validate', function () {
  if (this[BLOCKER] && this[BLOCKED]) {
    this.pairKey = createPairKey(this[BLOCKER], this[BLOCKED]);
  }
});

// Prevent duplicate relationships, regardless of direction.
blockedUsersSchema.index(
  { [PAIR_KEY]: 1 },
  { unique: true }
);

blockedUsersSchema.index({ [BLOCKER]: 1 });
blockedUsersSchema.index({ [BLOCKED]: 1 });

export type BlockedUsersType = InferSchemaType<typeof blockedUsersSchema>;
export type BlockedUsersTypeSchemaType = HydratedDocument<BlockedUsersType>;
export type BlockedUsersLean = BlockedUsersType & {
  _id: Types.ObjectId;
};

const BlockedUsers = (models[BLOCKED_USERS] as Model<BlockedUsersType>) ||
  model(BLOCKED_USERS, blockedUsersSchema);

export default BlockedUsers;
