/** Mobile-first content + shell breakpoints (match tokens/breakpoints.css). */
export const BP_SM = 640
export const BP_MD = 768
export const BP_LG = 1024
export const BP_XL = 1280
export const BP_2XL = 1536

export const SM_MQ = `(min-width: ${BP_SM}px)`
export const MD_MQ = `(min-width: ${BP_MD}px)`
export const LG_MQ = `(min-width: ${BP_LG}px)`

/** Match CSS shell switch: app chrome (bottom dock) below this width. */
export const DESKTOP_SHELL_MQ = `(min-width: ${BP_LG}px)`
export const DESKTOP_SHELL_MIN = BP_LG
