export const PROFILE_FIELD_NAMES = {
  USER_REF: 'user',
  DESCRIPTION: 'description',
  BANNER_IMAGE_URL: 'bannerImageUrl',
  BANNER_IMAGE_PUBLIC_ID: 'bannerImagePublicId',
  COUNTRY: 'country',
  STATE: 'state',
  CITY: 'city',
  OCCUPATION: 'occupation',
  HOBBIES: 'hobbies'
} as const;

export const ALLOWED_PROFILE_FIELD_NAMES: string[] = [
  PROFILE_FIELD_NAMES.DESCRIPTION,
  PROFILE_FIELD_NAMES.COUNTRY,
  PROFILE_FIELD_NAMES.STATE,
  PROFILE_FIELD_NAMES.CITY,
  PROFILE_FIELD_NAMES.OCCUPATION,
  PROFILE_FIELD_NAMES.HOBBIES
];

export const HOBBIES_ACTIONS = {
  ADD: 'add',
  REMOVE: 'remove',
  UPDATE: 'update'
} as const;

export type HobbiesAction = typeof HOBBIES_ACTIONS[keyof typeof HOBBIES_ACTIONS];