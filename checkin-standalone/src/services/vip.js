import { apiGet, apiPost } from "./api"; // Giả sử file api.js của bạn đã đúng

const apiUrl = {
  checkinv4: "http://192.168.100.11:8989/api/event/UpdateVip",
  getlistpaging:
    "http://192.168.100.11:8989/api/v4/VaoRa/GetListPageBySearch?PageNumber=1&PageSize=1000&Keyword=&Type=2",
};

const Vipapi = {
  // Hàm lấy danh sách
  GetList: () => {
    return apiGet(apiUrl.getlistpaging);
  },

  // Hàm cập nhật VIP
  // param nhận vào là object { HoVaTen, SoCMND, TenCoQuan, GioiTinh, isVip }
  ToggleVip: (param) => {
    console.log("🚀 ~ Vipapi Send Data:", param);

    return apiPost(apiUrl.checkinv4, {
      Name: param.HoVaTen, // Backend cần key "Name"
      CCCD: param.SoCMND, // Backend cần key "CCCD"
      CoQuan: param.TenCoQuan, // Backend cần key "CoQuan"
      GioiTinh: param.GioiTinh, // Backend cần key "GioiTinh"
      IsVip: !param.isVip, // Backend cần key "IsVip"
    });
  },
};

export default Vipapi;
