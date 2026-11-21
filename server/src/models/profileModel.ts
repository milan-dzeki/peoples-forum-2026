import {
  Schema,
  models,
  model,
  type InferSchemaType,
  type HydratedDocument,
  type Model,
  Types
} from 'mongoose';
import DATABASE_MODEL_NAMES from '@/constants/databaseModels';
import { PROFILE_FIELD_NAMES } from '@/constants/profile';
import profileModelValidationConfig from '@/dataConfigs/modelValidators/profileModelValidationConfig';

const { USER, PROFILE } = DATABASE_MODEL_NAMES;

const {
  USER_REF,
  DESCRIPTION,
  BANNER_IMAGE_URL,
  BANNER_IMAGE_PUBLIC_ID,
  COUNTRY,
  STATE,
  CITY,
  OCCUPATION,
  HOBBIES
} = PROFILE_FIELD_NAMES;

const {
  description,
  occupation,
  hobbies
} = profileModelValidationConfig;

const profileSchema = new Schema({
  [USER_REF]: {
    type: Schema.Types.ObjectId,
    ref: USER,
    required: true,
    unique: true
  },
  [DESCRIPTION]: {
    type: String,
    default: null,
    minlength: [
      description.minlength.value,
      description.minlength.errorMsg
    ],
    maxlength: [
      description.maxlength.value,
      description.maxlength.errorMsg
    ]
  },
  [BANNER_IMAGE_URL]: {
    type: String,
    default: null
  },
  // for cloudinary - to be able to use it for user deletions
  [BANNER_IMAGE_PUBLIC_ID]: {
    type: String,
    default: null
  },
  [COUNTRY]: {
    type: String,
    default: null
  },
  [STATE]: {
    type: String,
    default: null
  },
  [CITY]: {
    type: String,
    default: null
  },
  [OCCUPATION]: {
    type: String,
    default: null,
    minlength: [
      occupation.minlength.value,
      occupation.minlength.errorMsg
    ],
    maxlength: [
      occupation.maxlength.value,
      occupation.maxlength.errorMsg
    ]
  },
  [HOBBIES]: {
    type: [{
      type: String,
      minlength: [
        hobbies.minlength.value,
        hobbies.minlength.errorMsg
      ],
      maxlength: [
        hobbies.maxlength.value,
        hobbies.maxlength.errorMsg
      ]
    }],
    default: [],
    validate: {
      validator: (hobbiesList: string[]) => hobbiesList.length <= hobbies.maxitems.value,
      message: hobbies.maxitems.errorMsg
    }
  }
}, { timestamps: true });

export type ProfileType = InferSchemaType<typeof profileSchema>;
export type ProfileSchemaType = HydratedDocument<ProfileType>;
export type ProfileLean = ProfileType & {
  _id: Types.ObjectId;
};

const Profile = (models[PROFILE] as Model<ProfileType>) || model(PROFILE, profileSchema);

export default Profile;