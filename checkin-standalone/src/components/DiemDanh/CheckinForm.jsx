import React from "react";
import {
  FormContainer,
  FormTitle,
  FormGroup,
  Label,
  Input,
  Select,
  ButtonGroup,
  PrimaryButton,
  SecondaryButton,
} from "./style";

const CheckinForm = ({
  formData,
  onFormChange,
  onSubmit,
  isLoading,
  hideSubmitButton,
}) => {
  const handleChange = (e) => {
    const { name, value } = e.target;
    onFormChange(name, value);
  };

  const handleManualMode = () => {
    console.log("🔵 [CheckinForm] handleManualMode called");
    onSubmit(); // ← Không truyền parameter, chỉ gọi hàm
  };

  return (
    <FormContainer>
      <FormTitle>📋 Thông Tin Khách Hàng </FormTitle>

      <FormGroup>
        <Label htmlFor="hoTen">Họ và Tên *</Label>
        <Input
          id="hoTen"
          name="hoTen"
          type="text"
          value={formData.hoTen}
          onChange={handleChange}
          placeholder="Nhập họ và tên"
          disabled={isLoading}
          required
        />
      </FormGroup>

      <FormGroup>
        <Label htmlFor="soGiayTo">Số Giấy Tờ *</Label>
        <Input
          id="soGiayTo"
          name="soGiayTo"
          type="text"
          value={formData.soGiayTo}
          onChange={handleChange}
          placeholder="Nhập số giấy tờ"
          disabled={isLoading}
          required
        />
      </FormGroup>

      <FormGroup>
        <Label htmlFor="loaiGiayTo">Loại Giấy Tờ</Label>
        <Select
          id="loaiGiayTo"
          name="loaiGiayTo"
          value={formData.loaiGiayTo}
          onChange={handleChange}
          disabled={isLoading}
        >
          <option value="CCCD">Chứng chỉ căn cước</option>
          <option value="PASSPORT">Hộ chiếu</option>
          <option value="DRIVE_LICENSE">Bằng lái xe</option>
          <option value="OTHER">Khác</option>
        </Select>
      </FormGroup>

      <FormGroup>
        <Label htmlFor="gioiTinh">Giới Tính</Label>
        <Select
          id="gioiTinh"
          name="gioiTinh"
          value={formData.gioiTinh}
          onChange={handleChange}
          disabled={isLoading}
        >
          <option value="Nam">Nam</option>
          <option value="Nữ">Nữ</option>
          <option value="Khác">Khác</option>
        </Select>
      </FormGroup>

      <FormGroup>
        <Label htmlFor="soDienThoai">Số Điện Thoại</Label>
        <Input
          id="soDienThoai"
          name="soDienThoai"
          type="tel"
          value={formData.soDienThoai}
          onChange={handleChange}
          placeholder="Nhập số điện thoại"
          disabled={isLoading}
        />
      </FormGroup>

      <FormGroup>
        <Label htmlFor="diaChi">Địa Chỉ</Label>
        <Input
          id="diaChi"
          name="diaChi"
          type="text"
          value={formData.diaChi}
          onChange={handleChange}
          placeholder="Nhập địa chỉ"
          disabled={isLoading}
        />
      </FormGroup>

      <FormGroup>
        <Label htmlFor="noiCongTac">Nơi Công Tác</Label>
        <Input
          id="noiCongTac"
          name="noiCongTac"
          type="text"
          value={formData.noiCongTac}
          onChange={handleChange}
          placeholder="Nhập nơi công tác"
          disabled={isLoading}
        />
      </FormGroup>

      <ButtonGroup>
        {!hideSubmitButton && (
          <PrimaryButton
            onClick={handleManualMode}
            disabled={isLoading || !formData.hoTen}
          >
            📸 Chụp Ảnh
          </PrimaryButton>
        )}
      </ButtonGroup>
    </FormContainer>
  );
};

export default CheckinForm;
