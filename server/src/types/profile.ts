import type { FileWithPath } from '@/types/common';

export interface ProfileUpdateFields {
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