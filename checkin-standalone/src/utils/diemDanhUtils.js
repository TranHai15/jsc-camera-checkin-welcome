/**
 * Utility Functions for DiemDanh
 */

/**
 * Generate random 12-digit SoCMND based on current datetime
 * Format: YYYYMMDDHHmmss (but only 12 digits, so we take first 12)
 * Example: 202511251430 (2025-11-25 14:30)
 *
 * If needed to make it truly 12 digits with random suffix:
 * We use: YYMMDDHHmmss (12 digits exactly)
 *
 * @returns {string} 12-digit SoCMND string
 */
export const generateSoCMND = () => {
  const now = new Date();

  // Get components
  const year = now.getFullYear().toString().slice(-2); // Last 2 digits of year (25 for 2025)
  const month = String(now.getMonth() + 1).padStart(2, "0"); // 01-12
  const day = String(now.getDate()).padStart(2, "0"); // 01-31
  const hours = String(now.getHours()).padStart(2, "0"); // 00-23
  const minutes = String(now.getMinutes()).padStart(2, "0"); // 00-59
  const seconds = String(now.getSeconds()).padStart(2, "0"); // 00-59

  // Combine: YYMMDDHHmmss = 12 digits
  const soCMND = `${year}${month}${day}${hours}${minutes}${seconds}`;

  console.log(
    `✅ [UTILITY] Generated SoCMND: ${soCMND} from: ${now.toISOString()}`
  );
  return soCMND;
};

/**
 * Alternative: Generate with timestamp + random (more unique)
 * Format: YYMMDDHHmm + 2 random digits
 */
export const generateSoCMNDWithRandom = () => {
  const now = new Date();

  const year = now.getFullYear().toString().slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");

  // Add 2 random digits for uniqueness
  const randomSuffix = String(Math.floor(Math.random() * 100)).padStart(2, "0");

  const soCMND = `${year}${month}${day}${hours}${minutes}${randomSuffix}`;

  console.log(`✅ [UTILITY] Generated SoCMND (with random): ${soCMND}`);
  return soCMND;
};

/**
 * Validate if SoCMND is empty or whitespace
 * @param {string} soCMND - SoCMND value to check
 * @returns {boolean} true if empty/whitespace, false if has value
 */
export const isSoCMNDEmpty = (soCMND) => {
  return !soCMND || soCMND.trim() === "";
};

/**
 * Format payload before sending - auto-generate SoCMND if empty
 * @param {Object} payload - API payload object
 * @returns {Object} Formatted payload with SoCMND guaranteed
 */
export const formatPayloadWithSoCMND = (payload) => {
  const formattedPayload = { ...payload };

  // Check and generate SoCMND if empty
  if (isSoCMNDEmpty(formattedPayload.SoCMND)) {
    console.warn("⚠️ [UTILITY] SoCMND is empty, generating random SoCMND...");
    formattedPayload.SoCMND = generateSoCMND();
  }

  return formattedPayload;
};

/**
 * Validate form data before submission
 * @param {Object} formData - Form data object
 * @returns {Object} { isValid: boolean, errors: string[] }
 */
export const validateFormData = (formData) => {
  const errors = [];

  if (!formData.hoTen || formData.hoTen.trim() === "") {
    errors.push("Họ và tên không được bỏ trống");
  }

  if (!formData.noiCongTac || formData.noiCongTac.trim() === "") {
    errors.push("Nơi công tác không được bỏ trống");
  }

  // SoCMND can be empty (will be auto-generated), so no validation needed

  return {
    isValid: errors.length === 0,
    errors,
  };
};
