const Address = require('../models/Address');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../middleware/asyncHandler');

// ─── GET /api/addresses ───────────────────────────────────────────
exports.getAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ customer: req.user.id })
    .sort({ isDefault: -1, createdAt: -1 });

  return ApiResponse.success(addresses).send(res);
});

// ─── POST /api/addresses ──────────────────────────────────────────
exports.createAddress = asyncHandler(async (req, res) => {
  const { label, fullName, phone, street, city, province, postalCode, instructions, isDefault } = req.body;

  if (!fullName || !phone || !street || !city) {
    throw ApiError.badRequest('Full name, phone, street, and city are required');
  }

  if (isDefault) {
    await Address.updateMany({ customer: req.user.id }, { $set: { isDefault: false } });
  }

  const address = await Address.create({
    customer: req.user.id,
    label: label || 'Home',
    fullName,
    phone,
    street,
    city,
    province: province || '',
    postalCode: postalCode || '',
    instructions: instructions || '',
    isDefault: !!isDefault,
  });

  return ApiResponse.created(address, 'Address saved').send(res);
});

// ─── PUT /api/addresses/:id ───────────────────────────────────────
exports.updateAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({
    _id: req.params.id,
    customer: req.user.id,
  });
  if (!address) {
    throw ApiError.notFound('Address not found');
  }

  const { label, fullName, phone, street, city, province, postalCode, instructions, isDefault } = req.body;

  if (fullName !== undefined) {
    if (!String(fullName).trim()) throw ApiError.badRequest('Full name is required');
    address.fullName = fullName;
  }
  if (phone !== undefined) {
    if (!String(phone).trim()) throw ApiError.badRequest('Phone number is required');
    address.phone = phone;
  }
  if (street !== undefined) {
    if (!String(street).trim()) throw ApiError.badRequest('Street address is required');
    address.street = street;
  }
  if (city !== undefined) {
    if (!String(city).trim()) throw ApiError.badRequest('City is required');
    address.city = city;
  }
  if (label !== undefined) address.label = label;
  if (province !== undefined) address.province = province;
  if (postalCode !== undefined) address.postalCode = postalCode;
  if (instructions !== undefined) address.instructions = instructions;

  if (isDefault) {
    await Address.updateMany(
      { customer: req.user.id, _id: { $ne: address._id } },
      { $set: { isDefault: false } }
    );
    address.isDefault = true;
  } else if (isDefault === false && address.isDefault) {
    address.isDefault = false;
  }

  await address.save();

  return ApiResponse.success(address, 'Address updated').send(res);
});

// ─── DELETE /api/addresses/:id ────────────────────────────────────
exports.deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({
    _id: req.params.id,
    customer: req.user.id,
  });
  if (!address) {
    throw ApiError.notFound('Address not found');
  }

  await address.deleteOne();

  return ApiResponse.success(null, 'Address deleted').send(res);
});
