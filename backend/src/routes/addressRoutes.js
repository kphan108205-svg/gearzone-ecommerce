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
import { authenticate } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", authenticate, getAddresses);
router.post("/", authenticate, createAddressValidator, createAddress);
router.put("/:id", authenticate, updateAddressValidator, updateAddress);
router.delete("/:id", authenticate, addressIdValidator, deleteAddress);
router.patch(
	"/:id/default",
	authenticate,
	addressIdValidator,
	setDefaultAddress,
);

export default router;
