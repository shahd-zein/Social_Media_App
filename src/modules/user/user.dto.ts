import { z } from "zod";
import {
  updateProfile,
  updateProfileImage,
  softDelete,
  hardDelete,
  type updateCoverImages,
  type removeCoverImages,
  type restoreUser,
  type profile
} from "./user.validation";

export type UpdateProfileBodyDto = z.infer<typeof updateProfile.body>;

export type UpdateProfileImageBodyDto = z.infer<
  typeof updateProfileImage.body
>;

export type UpdateCoverImagesBodyDto = z.infer<
  typeof updateCoverImages.body
>;

export type RemoveCoverImagesBodyDto = z.infer<
  typeof removeCoverImages.body
>;

export type SoftDeleteParamsDto = z.infer<typeof softDelete.params>;

export type RestoreUserParamsDto = z.infer<typeof restoreUser.params>;

export type HardDeleteParamsDto = z.infer<typeof hardDelete.params>;

export type ProfileParamsDto = z.infer<typeof profile.params>;