const api = require("../../utils/api");

Page({
  data: {
    sbtId: "",
    filePath: "",
    uploaded: null, // { cid, contentHash }
    status: ""
  },

  onInputSbtId(e) {
    this.setData({ sbtId: e.detail.value });
  },

  async onPickImage() {
    try {
      const r = await wx.chooseImage({ count: 1, sizeType: ["original", "compressed"], sourceType: ["album", "camera"] });
      const path = r.tempFilePaths?.[0] || "";
      if (!path) return;
      this.setData({ filePath: path, uploaded: null, status: "已选择图片，准备上传" });
    } catch (e) {
      this.setData({ status: "选择图片取消/失败" });
    }
  },

  async onUpload() {
    if (!this.data.filePath) {
      this.setData({ status: "请先选择图片" });
      return;
    }
    this.setData({ status: "上传到 IPFS 中..." });
    try {
      const r = await api.ipfsUpload(this.data.filePath);
      this.setData({ uploaded: r, status: "上传成功" });
    } catch (e) {
      this.setData({ status: "上传失败：" + (e.message || "未知错误") });
    }
  },

  async onSubmitProof() {
    const sbtId = (this.data.sbtId || "").trim();
    if (!sbtId) {
      this.setData({ status: "请填写 SBT ID" });
      return;
    }
    if (!this.data.uploaded) {
      this.setData({ status: "请先上传文件到 IPFS" });
      return;
    }
    this.setData({ status: "提交凭证上链中..." });
    try {
      const { cid, contentHash } = this.data.uploaded;
      const r = await api.proofSubmit({ sbtId, cid, contentHash });
      const extra = r.proofId ? " proofId=" + r.proofId : "";
      this.setData({ status: "提交成功 tx=" + r.hash + extra });
    } catch (e) {
      this.setData({ status: "提交失败：" + (e.message || "未登录/网络错误") });
    }
  }
});