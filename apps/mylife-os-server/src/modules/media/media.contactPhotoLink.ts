import { createPrivateLinks } from "./media.privateLink";

// Links to contact photos (see media.privateLink).
export const { toUrl: toContactPhotoUrl, isValid: isValidContactPhotoLink } = createPrivateLinks("contacts", "contact-photo-link");
