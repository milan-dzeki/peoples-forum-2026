import type { FileWithPath } from '@/types/common';

export interface ValidateFieldParams {
  field: unknown;
  canBeEmptyString?: boolean;
}

export interface ValidatedFields {
  fields: {
    description: string | null;
    occupation: string | null;
    hobbies: string[];
    country: string | null;
    state: string | null;
    city: string | null;
    shouldRemoveBannerImage: boolean;
  };
  bannerImageFile: FileWithPath | null;
}