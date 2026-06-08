const express = require('express');
const router = express.Router();
const Inspection = require('../models/Inspection');
const NCR = require('../models/NCR');
const CAPA = require('../models/CAPA');

router.get('/:batchNo', async (req, res) => {
  try {
    const { batchNo } = req.params;
    if (!batchNo || batchNo.trim() === '') {
      return res.status(400).json({ success: false, message: '批次号不能为空' });
    }

    const inspections = await Inspection.find({ batchNo }).sort({ inspectionDate: 1 });
    if (inspections.length === 0) {
      return res.json({
        success: true,
        data: {
          batchNo,
          exists: false,
          summary: null,
          inspections: [],
          ncrs: [],
          capas: [],
          timeline: []
        }
      });
    }

    const productInfo = {
      productName: inspections[0].productName,
      productCode: inspections[0].productCode,
      supplier: inspections[0].supplier
    };

    const ncrs = await NCR.find({ batchNo }).populate('inspectionId', 'inspectionNo type inspector inspectionDate').sort({ reportedAt: 1 });

    const ncrIds = ncrs.map(n => n._id);
    const capas = await CAPA.find({
      $or: [
        { ncrId: { $in: ncrIds } },
        { problemStatement: { $regex: batchNo, $options: 'i' } }
      ]
    }).populate('ncrId', 'ncrNo').sort({ createdAt: 1 });

    const totalQuantity = inspections.reduce((sum, i) => sum + (i.quantity || 0), 0);
    const passCount = inspections.filter(i => i.conclusion === '合格').length;
    const failCount = inspections.filter(i => i.conclusion === '不合格').length;
    const pendingCount = inspections.filter(i => i.conclusion === '待定').length;

    const closedNCRs = ncrs.filter(n => n.status === '已关闭').length;
    const closedCAPAs = capas.filter(c => c.status === '已关闭').length;
    const verifiedEffectiveCAPAs = capas.filter(c => c.verificationResult === '有效').length;

    let overallStatus = '待处理';
    if (failCount > 0 && (ncrs.length === 0 || closedNCRs < ncrs.length)) {
      overallStatus = '处理中';
    } else if (failCount > 0 && closedNCRs === ncrs.length && closedCAPAs === capas.length && verifiedEffectiveCAPAs > 0) {
      overallStatus = '已闭环';
    } else if (failCount === 0 && pendingCount === 0) {
      overallStatus = '合格入库';
    }

    const summary = {
      ...productInfo,
      totalInspections: inspections.length,
      totalQuantity,
      passCount,
      failCount,
      pendingCount,
      totalNCRs: ncrs.length,
      closedNCRs,
      totalCAPAs: capas.length,
      closedCAPAs,
      verifiedEffectiveCAPAs,
      overallStatus
    };

    const timeline = [];

    inspections.forEach(ins => {
      timeline.push({
        type: 'inspection',
        id: ins._id,
        date: ins.inspectionDate,
        title: `${ins.type} - ${ins.inspectionNo}`,
        description: `检验员: ${ins.inspector} | 数量: ${ins.quantity} | 结论: ${ins.conclusion}`,
        status: ins.conclusion,
        data: ins
      });
    });

    ncrs.forEach(ncr => {
      timeline.push({
        type: 'ncr',
        id: ncr._id,
        date: ncr.reportedAt,
        title: `NCR 不合格报告 - ${ncr.ncrNo}`,
        description: `严重程度: ${ncr.severity} | 缺陷类型: ${ncr.defectType} | 状态: ${ncr.status}`,
        status: ncr.status,
        data: ncr
      });
    });

    capas.forEach(capa => {
      timeline.push({
        type: 'capa',
        id: capa._id,
        date: capa.createdAt,
        title: `CAPA 纠正预防措施 - ${capa.capaNo}`,
        description: `来源: ${capa.sourceType} | 状态: ${capa.status}${capa.verificationResult ? ` | 验证结果: ${capa.verificationResult}` : ''}`,
        status: capa.status,
        verificationResult: capa.verificationResult,
        data: capa
      });
    });

    timeline.sort((a, b) => new Date(a.date) - new Date(b.date));

    res.json({
      success: true,
      data: {
        batchNo,
        exists: true,
        summary,
        inspections,
        ncrs,
        capas,
        timeline
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
