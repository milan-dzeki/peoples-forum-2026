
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

const { USER, BLOCKED_USERS } = DATABASE_MODEL_NAMES;

const createPairKey = (userA: Types.ObjectId, userB: Types.ObjectId): string => {
  return [userA.toString(), userB.toString()].sort().join(':');
};

const blockedUsersSchema = new Schema({
  blocker: {
    type: Schema.Types.ObjectId,
    ref: USER,
    required: true
  },
  blocked: {
    type: Schema.Types.ObjectId,
    ref: USER,
    required: true,
    validate: {
      validator: function (
        this: { blocker: Types.ObjectId },
        blockedId: Types.ObjectId
      ) {
        return !blockedId.equals(this.blocker);
      },
      message: 'Users cannot block themselves'
    }
  },
  pairKey: {
    type: String,
    required: true,
    immutable: true
  }
}, { timestamps: true });

// Generate pairKey automatically before validation.
blockedUsersSchema.pre('validate', function () {
  if (this.blocker && this.blocked) {
    this.pairKey = createPairKey(this.blocker, this.blocked);
  }
});

// Prevent duplicate relationships, regardless of direction.
blockedUsersSchema.index(
  { pairKey: 1 },
  { unique: true }
);

blockedUsersSchema.index({ blocker: 1 });
blockedUsersSchema.index({ blocked: 1 });

export type BlockedUsersType = InferSchemaType<typeof blockedUsersSchema>;
export type BlockedUsersTypeSchemaType = HydratedDocument<BlockedUsersType>;

const BlockedUsers = (models[BLOCKED_USERS] as Model<BlockedUsersType>) ||
  model(BLOCKED_USERS, blockedUsersSchema);

export default BlockedUsers;
