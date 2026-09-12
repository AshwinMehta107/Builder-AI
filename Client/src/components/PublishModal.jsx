import React from "react";

const PublishModal = ({ publishUrl, onClose }) => {
  const handleCopyLink = () => {
    if (!publishUrl) return;
    navigator.clipboard.writeText(publishUrl);
    toast.success("public link copied to clipboard");
  };
  return (
    <div className="absolute inset-0 bg-zinc-950/40 backdrop-blur-xs flex items-center justify-center z-50">
      <div className="bg-white border border-zinc-200 shadow-lg rounded-xl max-w-md w-full p-6 mx-4 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-4">
          <XIcon size={16} />
        </button>
      </div>
    </div>
  );
};

export default PublishModal;
