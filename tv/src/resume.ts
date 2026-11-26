/**
 * Where the player starts a video: where it was left (a page opened from the player, its channel,
 * unmounts it; BACK resumes) or where its card's preview was when OK opened it.
 */
export const resumeAt = new Map<string, number>();
