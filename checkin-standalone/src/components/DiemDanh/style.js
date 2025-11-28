import styled from "styled-components";

// ============================================
// MAIN WRAPPER
// ============================================
export const MainWrapper = styled.div`
  width: 100%;
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

// ============================================
// HEADER
// ============================================
export const HeaderContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
  padding: 16px 24px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  margin-bottom: 20px;

  @media (max-width: 768px) {
    flex-direction: column;
    gap: 12px;
    text-align: center;
  }
`;

export const Title = styled.h1`
  font-size: 28px;
  font-weight: bold;
  color: #333;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 12px;
`;

export const StatusBadge = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: ${(props) => (props.connected ? "#e8f5e9" : "#ffebee")};
  border-radius: 8px;
  color: ${(props) => (props.connected ? "#27ae60" : "#c62828")};
  font-weight: 500;
  font-size: 14px;

  svg {
    width: 18px;
    height: 18px;
  }
`;

// ============================================
// CONTENT GRID
// ============================================
export const ContentGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  max-width: 1600px;
  margin: 0 auto;
  width: 100%;
  align-items: start;

  @media (max-width: 1024px) {
    grid-template-columns: 1fr;
    gap: 16px;
  }
`;

// ============================================
// LEFT COLUMN - FORM & INFO
// ============================================
export const LeftColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const FormContainer = styled.div`
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
`;

export const FormTitle = styled.h2`
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin: 0 0 20px 0;
  padding-bottom: 12px;
  border-bottom: 2px solid #667eea;
`;

export const FormGroup = styled.div`
  margin-bottom: 16px;

  &:last-child {
    margin-bottom: 0;
  }
`;

export const Label = styled.label`
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: #555;
  margin-bottom: 8px;
`;

export const Input = styled.input`
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.3s ease;

  &:focus {
    outline: none;
    border-color: #667eea;
    box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
  }

  &:disabled {
    background: #f5f5f5;
    color: #999;
    cursor: not-allowed;
  }
`;

export const Select = styled.select`
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.3s ease;

  &:focus {
    outline: none;
    border-color: #667eea;
    box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
  }

  &:disabled {
    background: #f5f5f5;
    color: #999;
    cursor: not-allowed;
  }
`;

export const ButtonGroup = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 20px;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`;

export const Button = styled.button`
  padding: 12px 20px;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }
`;

export const PrimaryButton = styled(Button)`
  background: #667eea;
  color: white;

  &:hover:not(:disabled) {
    background: #5568d3;
  }
`;

export const SecondaryButton = styled(Button)`
  background: #f0f0f0;
  color: #333;

  &:hover:not(:disabled) {
    background: #e0e0e0;
  }
`;

export const DangerButton = styled(Button)`
  background: #f44336;
  color: white;

  &:hover:not(:disabled) {
    background: #d32f2f;
  }
`;

export const SuccessButton = styled(Button)`
  background: #4caf50;
  color: white;

  &:hover:not(:disabled) {
    background: #388e3c;
  }
`;

// ============================================
// INFO CARD
// ============================================
export const InfoCard = styled.div`
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
`;

export const InfoGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
`;

export const InfoRow = styled.div`
  display: flex;
  gap: 12px;
  padding: 8px;
  background: #f9f9f9;
  border-radius: 6px;
`;

export const InfoLabel = styled.span`
  font-weight: 600;
  color: #666;
  min-width: 120px;
`;

export const InfoValue = styled.span`
  color: #333;
  word-break: break-all;
`;

// ============================================
// IMAGE CONTAINER
// ============================================
export const ImageContainer = styled.div`
  border: 3px solid #4caf50;
  border-radius: 12px;
  overflow: hidden;
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
  max-height: 420px;

  img {
    width: 100%;
    height: auto;
    display: block;
    object-fit: contain;
    max-height: 380px;
  }
`;

export const ImageLabel = styled.div`
  background: #e8f5e9;
  padding: 8px 12px;
  text-align: center;
  color: #27ae60;
  font-weight: 600;
  font-size: 13px;
`;

// ============================================
// RIGHT COLUMN - CAMERA & STATUS
// ============================================
export const RightColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
`;

export const CameraContainer = styled.div`
  background: white;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  flex: 1;
  overflow: hidden;
`;

export const CameraTitle = styled.h3`
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin: 0;
  width: 100%;
  padding-bottom: 8px;
  border-bottom: 2px solid #667eea;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const VideoStreamWrapper = styled.div`
  width: 100%;
  border-radius: 8px;
  overflow: hidden;
  background: #000;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  max-height: 400px;

  img {
    width: 100%;
    height: 100%;
    display: block;
    object-fit: contain;
  }
`;

export const StatusBox = styled.div`
  width: 100%;
  padding: 16px;
  background: ${(props) => {
    if (props.status === "success") return "#e8f5e9";
    if (props.status === "error") return "#ffebee";
    if (props.status === "warning") return "#fff3e0";
    return "#e3f2fd";
  }};
  border-left: 4px solid
    ${(props) => {
      if (props.status === "success") return "#4caf50";
      if (props.status === "error") return "#f44336";
      if (props.status === "warning") return "#ff9800";
      return "#2196f3";
    }};
  border-radius: 6px;
  text-align: center;
`;

export const StatusText = styled.p`
  font-size: 14px;
  font-weight: 500;
  color: #333;
  margin: 0;
  animation: ${(props) => (props.animate ? `pulse 1s infinite` : "none")};

  @keyframes pulse {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.7;
    }
  }
`;

// ============================================
// ACTION BUTTONS CONTAINER
// ============================================
export const ActionContainer = styled.div`
  background: white;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

export const ActionButtonGroup = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`;

// ============================================
// ALERT BOX
// ============================================
export const AlertBox = styled.div`
  background: ${(props) => {
    if (props.type === "error") return "#ffebee";
    if (props.type === "success") return "#e8f5e9";
    if (props.type === "warning") return "#fff3e0";
    return "#e3f2fd";
  }};
  border-left: 4px solid
    ${(props) => {
      if (props.type === "error") return "#f44336";
      if (props.type === "success") return "#4caf50";
      if (props.type === "warning") return "#ff9800";
      return "#2196f3";
    }};
  padding: 16px;
  border-radius: 8px;
  color: ${(props) => {
    if (props.type === "error") return "#c62828";
    if (props.type === "success") return "#2e7d32";
    if (props.type === "warning") return "#e65100";
    return "#1565c0";
  }};
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 500;
  font-size: 14px;
  margin-top: 16px;

  svg {
    width: 20px;
    height: 20px;
    flex-shrink: 0;
  }
`;

// ============================================
// MODAL BACKDROP & MODAL
// ============================================
export const ModalBackdrop = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
`;

export const ModalContent = styled.div`
  background: white;
  border-radius: 12px;
  padding: 32px;
  max-width: 400px;
  width: 100%;
  text-align: center;
  animation: slideIn 0.3s ease;

  @keyframes slideIn {
    from {
      opacity: 0;
      transform: translateY(-20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

export const ModalIcon = styled.div`
  font-size: 64px;
  margin-bottom: 16px;
`;

export const ModalTitle = styled.h2`
  font-size: 24px;
  font-weight: 600;
  color: #333;
  margin: 0 0 12px 0;
`;

export const ModalMessage = styled.p`
  font-size: 16px;
  color: #666;
  margin: 0 0 24px 0;
  line-height: 1.5;
`;

export const ModalButtonGroup = styled.div`
  display: flex;
  gap: 12px;
  justify-content: center;
`;

export const ModalButton = styled(Button)`
  flex: 1;
`;
