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
	deleteAddressValidator,
} from "../validators/addressValidator.js";
import { authenticate } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", authenticate, getAddresses);
router.post("/", authenticate, createAddressValidator, createAddress);
router.put("/:id", authenticate, updateAddressValidator, updateAddress);
router.delete("/:id", authenticate, deleteAddressValidator, deleteAddress);
router.patch("/:id/default", authenticate, setDefaultAddress);

export default router;
