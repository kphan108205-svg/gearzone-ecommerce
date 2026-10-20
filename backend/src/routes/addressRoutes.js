import { Router } from "express";

import {
	createAddress,
	updateAddress,
	deleteAddress,
	getAddresses,
	setDefaultAddress,
} from "../controllers/addressController.js";
import {
	createAddressValidator,
	updateAddressValidator,
	addressIdValidator,
} from "../validators/addressValidator.js";
import { authenticateUser } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", authenticateUser, getAddresses);
router.post("/", authenticateUser, createAddressValidator, createAddress);
router.put("/:id", authenticateUser, updateAddressValidator, updateAddress);
router.delete("/:id", authenticateUser, addressIdValidator, deleteAddress);
router.patch(
	"/:id/default",
	authenticateUser,
	addressIdValidator,
	setDefaultAddress,
);

export default router;
