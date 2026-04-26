import { GlobalRepository } from "#database/repositories/globalRepository.js";
import { RequestRegister, ResponseAPI } from "#types/express.js";
import { parseDoctype } from "#utils/parseDocType.js";
const UserRepo = GlobalRepository.userRepository;

export const registerController = async (req: RequestRegister, res: ResponseAPI) => {
  try {
    const { country, dni, documentType, email, firstName, identityAddr, image, lastName, phone, privyId, profileAddr, reputationAddr, wallet } =
      req.body;
    const user = await UserRepo.save(
      UserRepo.create({
        country,
        dni,
        documentType: parseDoctype(documentType),
        email,
        firstName,
        identityAddr,
        image,
        lastName,
        phone,
        privyId,
        reputationProfileAddr: reputationAddr,
        userProfileAddr: profileAddr,
        wallet,
      }),
    );
    res.json({
      data: user,
      message: "User registered successfully",
      status: true,
    });
  } catch (error) {
    console.log("Error registering user:", error);
    res.status(500).json({
      message: "Error registering user",
      status: false,
    });
  }
};
