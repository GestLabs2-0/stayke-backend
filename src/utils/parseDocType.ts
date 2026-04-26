import { DocType } from "#database/models/UserEntity.js";

export const parseDoctype = (doctype: string): DocType => {
  switch (doctype) {
    case "DriversLicense":
      return DocType.DriversLicense;
    case "IdCard":
      return DocType.IdCard;
    case "Passport":
      return DocType.Passport;
    default:
      throw new Error(`Unknown doctype: ${doctype}`);
  }
};
