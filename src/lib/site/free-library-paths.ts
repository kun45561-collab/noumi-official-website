// Shared by server routes and interactive cards without importing the editorial catalogue.
export const root = '/resources'
export const pathFor = (slug: string) => root + '/' + slug
export const assetFor = (file: string) => '/assets/free-library/' + file
