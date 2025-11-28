import React, { useMemo, useEffect, useState, useRef } from "react";
import { ClockCircleOutlined, UserSwitchOutlined } from "@ant-design/icons";
import moment from "moment";
import { CheckinListWrapper } from "./style";
import defaultUser from "../../../assets/images/user.jpg";
import { useCheckinContext } from "../../../context/CheckinContext";
import { message } from "antd";

const shortenNumberString = (str) => {
  if (!str) return "";
  if (str.length <= 6) return str;
  return str.slice(0, 3) + "........." + str.slice(-3);
};

const CheckinList = ({
  loading = false,
  onScroll,
  checkIn,
  defaultUserImage = defaultUser,
}) => {
  // ⭐ Get Context - lấy cả checkinList và fetchCheckinList
  const { checkinList, fetchCheckinList } = useCheckinContext();

  // ⭐ Local state for pagination
  const [localLoading, setLocalLoading] = useState(loading);
  const filterDataRef = useRef({
    PageNumber: 1,
    PageSize: 10,
    TotalRow: null,
  });

  console.log(
    "📊 [CHECKIN_LIST] Current checkinList from Context:",
    checkinList
  );

  // ⭐ Load initial list when component mounts
  useEffect(() => {
    console.log("📋 [CHECKIN_LIST] Mounting, fetching initial list...");
    loadInitialList();
  }, []);

  // ⭐ Listen to checkinList changes from Context - auto-update khi có khách mới
  useEffect(() => {
    if (checkinList.length > 0) {
      console.log(
        "🔄 [CHECKIN_LIST] Context checkinList updated! New count:",
        checkinList.length
      );
      // UI sẽ render lại tự động vì checkinList là state
    }
  }, [checkinList]);

  // ⭐ Fetch initial list
  const loadInitialList = async () => {
    setLocalLoading(true);
    try {
      const result = await fetchCheckinList(
        filterDataRef.current,
        true // isFirstPage
      );

      if (result.success) {
        console.log("✅ [CHECKIN_LIST] Initial list loaded");
        filterDataRef.current.TotalRow = result.totalRow;
      } else {
        console.error(
          "❌ [CHECKIN_LIST] Failed to load initial list:",
          result.message
        );
        message.warning(result.message);
      }
    } catch (error) {
      console.error("❌ [CHECKIN_LIST] Error loading initial list:", error);
      message.warning("Lỗi khi tải danh sách check-in");
    } finally {
      setLocalLoading(false);
    }
  };

  // ⭐ Handle scroll pagination
  const handleScrollPagination = async (e) => {
    const container = e.target;
    const isBottom =
      container.scrollTop === container.scrollHeight - container.clientHeight;

    if (
      isBottom &&
      checkinList.length < (filterDataRef.current.TotalRow || 0)
    ) {
      console.log("📄 [CHECKIN_LIST] Scroll to bottom, loading next page...");

      filterDataRef.current.PageNumber += 1;
      setLocalLoading(true);

      try {
        const result = await fetchCheckinList(
          filterDataRef.current,
          false // isFirstPage = false (append)
        );

        if (result.success) {
          console.log(
            `✅ [CHECKIN_LIST] Page ${filterDataRef.current.PageNumber} loaded`
          );
          filterDataRef.current.TotalRow = result.totalRow;
        } else {
          console.error(
            "❌ [CHECKIN_LIST] Failed to load next page:",
            result.message
          );
          message.warning(result.message);
          // Reset page number if failed
          filterDataRef.current.PageNumber -= 1;
        }
      } catch (error) {
        console.error("❌ [CHECKIN_LIST] Error loading next page:", error);
        message.warning("Lỗi khi tải trang tiếp theo");
        // Reset page number if failed
        filterDataRef.current.PageNumber -= 1;
      } finally {
        setLocalLoading(false);
      }
    }

    // Call parent onScroll if provided
    if (onScroll) {
      onScroll(e);
    }
  };
  const newestItemId = useMemo(() => {
    if (checkinList.length === 0) return null;

    // Sắp xếp theo GioVao hoặc checkInTime (cái nào có) giảm dần (mới nhất trước)
    const sorted = [...checkinList].sort((a, b) => {
      // Lấy time từ GioVao hoặc checkInTime
      const timeA = moment(a.GioVao || a.checkInTime).valueOf();
      const timeB = moment(b.GioVao || b.checkInTime).valueOf();
      return timeB - timeA; // Mới nhất trước
    });

    // Lấy item mới nhất (đầu tiên sau khi sort)
    return sorted[0]?.GioVao || sorted[0]?.checkInTime || null;
  }, [checkinList]);
  const gender = (key) => {
    switch (key) {
      case "Nam":
        return "Ông";
      case "Nữ":
        return "Bà";
      default:
        return "Khách";
    }
  };
  return (
    <CheckinListWrapper>
      <div className="list-title">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            height: "30px",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              marginBottom: "8px",
              height: "30px",
              margin: 0,
            }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="lucide lucide-users w-6 h-6"
            >
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
            <h2
              style={{
                fontSize: "24px",
                display: "flex",
                alignItems: "center",
                fontWeight: "bold",
                color: "white",
                margin: 0,
              }}
            >
              Khách đã đến
            </h2>
          </div>
          <p style={{ padding: 0, margin: 0 }}>{checkIn}</p>
        </div>
      </div>

      <div
        className={`customer-list ${
          checkinList.length === 0 ? "customer-list__empty" : ""
        }`}
        onScroll={handleScrollPagination}
      >
        {checkinList.length === 0 ? (
          <></>
        ) : (
          checkinList.map((item, index) => {
            const isNewest = item.GioVao === newestItemId;
            const itemKey = item.id || `${item.SoCMND}_${item.GioVao}_${index}`;
            return (
              <div
                className={`customer-card ${
                  isNewest ? "customer-card--new" : ""
                }`}
                key={itemKey}
              >
                {isNewest && <span className="new-badge">Mới</span>}
                <img
                  src={
                    item.AnhChanDungBase64 !== ""
                      ? item.AnhChanDungBase64
                      : defaultUserImage
                  }
                  alt=""
                  className="customer-avatar"
                />
                <div className="customer-info">
                  <div className="info">
                    <div className="customer-name">
                      {gender(item.GioiTinh)} {item.HoVaTen}
                    </div>
                    <div className="customer-cccd">
                      {shortenNumberString(item.SoCMND)}
                    </div>
                    <div className="customer-checkin">
                      <ClockCircleOutlined />{" "}
                      {moment(item.GioVao).format("HH:mm ")}
                    </div>
                  </div>
                  <div className="status">
                    <p className="status-customer__checkin">Đã vào</p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </CheckinListWrapper>
  );
};

export default CheckinList;
