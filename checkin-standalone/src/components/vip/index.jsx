import React, { useState, useEffect } from "react";
import "./vip.css";
import Vipapi from "../../services/vip";

function Vip() {
  // --- 1. STATE QUẢN LÝ ---
  const [users, setUsers] = useState([]); // Danh sách user
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // State bộ lọc
  const [filterParams, setFilterParams] = useState({
    keyword: "",
    isVipOnly: false,
  });

  // State Modal (Lưu đầy đủ thông tin để gửi API update)
  const [modal, setModal] = useState({
    isOpen: false,
    targetId: null, // Sẽ map với SoCMND
    targetName: "", // Sẽ map với HoVaTen
    coquan: "", // Sẽ map với TenCoQuan
    sex: "", // Sẽ map với GioiTinh
    isVip: false, // Trạng thái hiện tại
  });

  // --- 2. GỌI API LẤY DANH SÁCH ---
  const fetchData = () => {
    setIsLoading(true);
    setError(null);

    Vipapi.GetList()
      .then((response) => {
        // Kiểm tra cấu trúc response để tránh lỗi crash
        if (response && response.data && Array.isArray(response.data.Data)) {
          const mappedData = response.data.Data.map((item) => ({
            id: item.SoCMND, // Dùng SoCMND làm ID duy nhất
            name: item.HoVaTen,
            cccd: item.SoCMND,
            org: item.TenCoQuan,
            gioitinh: item.GioiTinh,
            isVip: item.IsShow, // Giả sử API trả về IsShow là trạng thái VIP
          }));
          setUsers(mappedData);
        } else {
          console.warn("API không trả về đúng định dạng mảng Data");
          setUsers([]);
        }
      })
      .catch((err) => {
        console.error("API Error:", err);
        setError("Không thể tải dữ liệu.");
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  useEffect(() => {
    fetchData();
  }, []);

  // --- 3. XỬ LÝ FILTER ---
  const filteredUsers = users.filter((user) => {
    const userName = user.name ? user.name.toLowerCase() : "";
    const userOrg = user.org ? user.org.toLowerCase() : "";
    const userCccd = user.cccd ? user.cccd.toString() : "";
    const keyword = filterParams.keyword.toLowerCase();

    const matchesKeyword =
      userName.includes(keyword) ||
      userCccd.includes(keyword) ||
      userOrg.includes(keyword);

    const matchesVip = filterParams.isVipOnly ? user.isVip === false : true;

    return matchesKeyword && matchesVip;
  });

  // --- 4. XỬ LÝ MODAL & UPDATE ---

  // Khi click vào checkbox ở hàng -> Mở modal và lưu thông tin
  const handleRowCheckboxClick = (user) => {
    setModal({
      isOpen: true,
      targetId: user.id,
      targetName: user.name,
      coquan: user.org,
      sex: user.gioitinh,
      isVip: user.isVip,
    });
  };

  const closeModal = () => {
    setModal({ ...modal, isOpen: false });
  };

  // Logic xác nhận Update
  const confirmAction = () => {
    if (modal.targetId) {
      // Tính toán trạng thái mới (ngược lại với hiện tại)
      const newVipStatus = !modal.isVip;

      // Tạo object dữ liệu chuẩn để gửi sang Service
      const apiPayload = {
        HoVaTen: modal.targetName,
        SoCMND: modal.targetId,
        TenCoQuan: modal.coquan,
        GioiTinh: modal.sex,
        isVip: newVipStatus, // Gửi trạng thái MỚI
      };

      // Gọi API
      Vipapi.ToggleVip(apiPayload)
        .then((response) => {
          console.log("Update Success:", response);
          setUsers((prevUsers) =>
            prevUsers.map((user) => {
              if (user.id === modal.targetId) {
                return { ...user, isVip: newVipStatus };
              }
              return user;
            })
          );
          const mesage = response?.data.Mesage || "Cap nhat";
          closeModal();
          // alert(mesage);
        })
        .catch((e) => {
          console.error(e);
          alert("Lỗi khi cập nhật trạng thái!");
          closeModal();
        });
    }
  };

  // --- 5. RENDER GIAO DIỆN ---
  return (
    <div className="container">
      <h2>Quản lý VIP</h2>

      {/* Bộ lọc */}
      <div className="filter-section">
        <input
          type="text"
          className="search-input"
          placeholder="Tìm kiếm (Tên, CCCD, Cơ quan)..."
          value={filterParams.keyword}
          onChange={(e) =>
            setFilterParams({ ...filterParams, keyword: e.target.value })
          }
        />
        <label className="vip-filter-label">
          <input
            type="checkbox"
            checked={filterParams.isVipOnly}
            onChange={(e) =>
              setFilterParams({ ...filterParams, isVipOnly: e.target.checked })
            }
          />
          Chỉ hiện VIP
        </label>
      </div>

      {/* Loading & Error */}
      {isLoading && (
        <div className="loading-container">Đang tải dữ liệu...</div>
      )}

      {!isLoading && error && (
        <div className="error-container">
          <p>{error}</p>
          <button className="btn btn-retry" onClick={fetchData}>
            Thử lại
          </button>
        </div>
      )}

      {/* Bảng dữ liệu */}
      {!isLoading && !error && (
        <table className="user-table">
          <thead>
            <tr>
              <th style={{ width: "50px" }}>STT</th>
              <th>Họ và Tên</th>
              <th>CCCD</th>
              <th>Cơ quan</th>
              <th style={{ textAlign: "center" }}>Trạng thái VIP</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length > 0 ? (
              filteredUsers.map((user, index) => (
                <tr key={user.id || index}>
                  <td>{index + 1}</td>
                  <td>{user.name || "---"}</td>
                  <td>{user.cccd || "---"}</td>
                  <td>{user.org || "---"}</td>

                  {/* Cột hiển thị trạng thái VIP */}
                  <td className="vip-cell">
                    <div className="vip-status">
                      <input
                        type="checkbox"
                        checked={!!!user.isVip}
                        onChange={() => handleRowCheckboxClick(user)}
                      />
                      {!user.isVip && <span className="vip-label">VIP</span>}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan="6"
                  style={{ textAlign: "center", padding: "20px" }}
                >
                  Không tìm thấy dữ liệu.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}

      {/* Modal Popup */}
      {modal.isOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Xác nhận thay đổi</h3>
            <p>
              Bạn có chắc chắn muốn{" "}
              <strong>{modal.isVip ? "HỦY VIP" : "THÊM VIP"}</strong> cho user:
              <br />
              <span style={{ color: "#007bff", fontSize: "1.1em" }}>
                {modal.targetName}
              </span>
              ?
            </p>
            <div className="modal-actions">
              <button className="btn btn-confirm" onClick={confirmAction}>
                Đồng ý
              </button>
              <button className="btn btn-cancel" onClick={closeModal}>
                Hủy bỏ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Vip;
