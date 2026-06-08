import { useState } from 'react'
import { Search, ClipboardCheck, AlertTriangle, Wrench, Package, CheckCircle2, Clock, XCircle, FileText, GitBranch } from 'lucide-react'
import { useQuality } from '../context/QualityContext'
import StatCard from '../components/StatCard'

const statusColorMap = {
  '合格': 'bg-green-100 text-green-700 border-green-200',
  '不合格': 'bg-red-100 text-red-700 border-red-200',
  '待定': 'bg-yellow-100 text-yellow-700 border-yellow-200',
  '待处理': 'bg-yellow-100 text-yellow-700 border-yellow-200',
  '处理中': 'bg-blue-100 text-blue-700 border-blue-200',
  '已关闭': 'bg-green-100 text-green-700 border-green-200',
  '待启动': 'bg-slate-100 text-slate-700 border-slate-200',
  '进行中': 'bg-blue-100 text-blue-700 border-blue-200',
  '待验证': 'bg-purple-100 text-purple-700 border-purple-200',
  '有效': 'bg-green-100 text-green-700 border-green-200',
  '无效': 'bg-red-100 text-red-700 border-red-200',
  '合格入库': 'bg-green-100 text-green-700 border-green-200',
  '已闭环': 'bg-emerald-100 text-emerald-700 border-emerald-200'
}

const overallStatusIcon = {
  '合格入库': CheckCircle2,
  '处理中': Clock,
  '待处理': Clock,
  '已闭环': CheckCircle2
}

function formatDate(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return d.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export default function BatchTrace() {
  const [searchInput, setSearchInput] = useState('')
  const [searchedBatch, setSearchedBatch] = useState('')
  const { fetchBatchTrace, batchTrace, loading } = useQuality()

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!searchInput.trim()) return
    setSearchedBatch(searchInput.trim())
    await fetchBatchTrace(searchInput.trim())
  }

  const renderTimeline = () => {
    if (!batchTrace?.timeline?.length) return null
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <GitBranch size={20} className="text-primary-600" />
          质量事件时间线
        </h3>
        <div className="relative">
          <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-slate-200"></div>
          <div className="space-y-4">
            {batchTrace.timeline.map((event, idx) => {
              let Icon = FileText
              let iconBg = 'bg-slate-500'
              if (event.type === 'inspection') {
                Icon = ClipboardCheck
                iconBg = 'bg-blue-500'
              } else if (event.type === 'ncr') {
                Icon = AlertTriangle
                iconBg = 'bg-red-500'
              } else if (event.type === 'capa') {
                Icon = Wrench
                iconBg = 'bg-purple-500'
              }
              return (
                <div key={idx} className="relative pl-12">
                  <div className={`absolute left-0 w-8 h-8 rounded-full ${iconBg} text-white flex items-center justify-center`}>
                    <Icon size={16} />
                  </div>
                  <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <h4 className="font-semibold text-slate-800">{event.title}</h4>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500">{formatDate(event.date)}</span>
                        <span className={`px-2 py-0.5 rounded text-xs border ${statusColorMap[event.status] || 'bg-slate-100 text-slate-700'}`}>
                          {event.status}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-slate-600">{event.description}</p>
                    {event.type === 'inspection' && event.data?.items && (
                      <div className="mt-3 pt-3 border-t border-slate-200">
                        <div className="text-xs font-medium text-slate-500 mb-2">检验项目明细：</div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {event.data.items.map((item, i) => (
                            <div key={i} className="text-xs bg-white rounded p-2 border border-slate-100">
                              <div className="flex justify-between">
                                <span className="font-medium">{item.name}</span>
                                <span className={`px-1.5 py-0.5 rounded ${statusColorMap[item.result] || ''}`}>{item.result}</span>
                              </div>
                              <div className="text-slate-500 mt-1">
                                标准: {item.standard}
                                {item.measuredValue && ` | 实测: ${item.measuredValue}${item.unit || ''}`}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {event.type === 'ncr' && (
                      <div className="mt-3 pt-3 border-t border-slate-200 text-sm space-y-1">
                        <div><span className="text-slate-500">问题描述：</span>{event.data.problemDescription}</div>
                        {event.data.rootCause && <div><span className="text-slate-500">根因分析：</span>{event.data.rootCause}</div>}
                        <div><span className="text-slate-500">处置方式：</span>{event.data.disposition}</div>
                        <div><span className="text-slate-500">责任部门：</span>{event.data.responsibleDept || '-'}</div>
                      </div>
                    )}
                    {event.type === 'capa' && (
                      <div className="mt-3 pt-3 border-t border-slate-200 text-sm space-y-2">
                        <div><span className="text-slate-500">问题陈述：</span>{event.data.problemStatement}</div>
                        <div><span className="text-slate-500">根因分析：</span>{event.data.rootCauseAnalysis}</div>
                        {event.data.actions?.length > 0 && (
                          <div>
                            <div className="text-slate-500 mb-1">纠正预防措施：</div>
                            <div className="space-y-1">
                              {event.data.actions.map((a, i) => (
                                <div key={i} className="bg-white rounded p-2 border border-slate-100 text-xs">
                                  <div className="flex justify-between">
                                    <span className="font-medium">{a.description}</span>
                                    <span className={`px-1.5 py-0.5 rounded ${statusColorMap[a.status] || ''}`}>{a.status}</span>
                                  </div>
                                  <div className="text-slate-500 mt-1">
                                    负责人: {a.responsible} | 目标: {formatDate(a.targetDate)}
                                    {a.completedDate && ` | 完成: ${formatDate(a.completedDate)}`}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        {event.data.verificationResult && (
                          <div className="flex items-center gap-4">
                            <span><span className="text-slate-500">验证结果：</span><span className={`px-2 py-0.5 rounded border ${statusColorMap[event.data.verificationResult]}`}>{event.data.verificationResult}</span></span>
                            {event.data.verifiedBy && <span className="text-slate-500">验证人: {event.data.verifiedBy}</span>}
                            {event.data.verifiedAt && <span className="text-slate-500">验证时间: {formatDate(event.data.verifiedAt)}</span>}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">批次质量档案追踪</h1>
      </div>

      <form onSubmit={handleSearch} className="card">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="输入批次号进行查询，例如：BATCH20240101001"
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !searchInput.trim()}
            className="px-6 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium flex items-center gap-2"
          >
            <Search size={18} />
            查询档案
          </button>
        </div>
      </form>

      {searchedBatch && !loading && !batchTrace?.exists && (
        <div className="card text-center py-12">
          <XCircle size={48} className="mx-auto text-slate-300 mb-3" />
          <div className="text-lg font-medium text-slate-600">未找到批次号 "{searchedBatch}" 的相关记录</div>
          <div className="text-sm text-slate-400 mt-1">请检查批次号是否正确</div>
        </div>
      )}

      {batchTrace?.exists && batchTrace.summary && (
        <>
          <div className="card">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center">
                  <Package size={28} />
                </div>
                <div>
                  <div className="text-sm text-slate-500">批次号</div>
                  <div className="text-xl font-bold">{batchTrace.batchNo}</div>
                  <div className="text-sm text-slate-600 mt-1">
                    {batchTrace.summary.productName} ({batchTrace.summary.productCode})
                    {batchTrace.summary.supplier && ` · 供应商: ${batchTrace.summary.supplier}`}
                  </div>
                </div>
              </div>
              <div className={`px-4 py-2 rounded-lg border flex items-center gap-2 ${statusColorMap[batchTrace.summary.overallStatus]}`}>
                {overallStatusIcon[batchTrace.summary.overallStatus] && (
                  <span className="w-5 h-5">
                    {(() => {
                      const Icon = overallStatusIcon[batchTrace.summary.overallStatus]
                      return <Icon size={20} />
                    })()}
                  </span>
                )}
                <span className="font-semibold">{batchTrace.summary.overallStatus}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              <StatCard title="检验次数" value={batchTrace.summary.totalInspections} icon={ClipboardCheck} color="blue" subtext={`总数量 ${batchTrace.summary.totalQuantity}`} />
              <StatCard title="检验合格" value={batchTrace.summary.passCount} icon={CheckCircle2} color="green" />
              <StatCard title="检验不合格" value={batchTrace.summary.failCount} icon={XCircle} color="red" subtext={`待定 ${batchTrace.summary.pendingCount}`} />
              <StatCard title="NCR 总数" value={batchTrace.summary.totalNCRs} icon={AlertTriangle} color="red" subtext={`已关闭 ${batchTrace.summary.closedNCRs}`} />
              <StatCard title="CAPA 总数" value={batchTrace.summary.totalCAPAs} icon={Wrench} color="purple" subtext={`已关闭 ${batchTrace.summary.closedCAPAs}`} />
              <StatCard title="验证有效" value={batchTrace.summary.verifiedEffectiveCAPAs} icon={CheckCircle2} color="green" subtext="CAPA验证有效数" />
            </div>
          </div>

          {renderTimeline()}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="card">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <ClipboardCheck size={16} className="text-blue-600" />
                检验记录 ({batchTrace.inspections?.length || 0})
              </h3>
              <div className="space-y-2 max-h-96 overflow-auto">
                {batchTrace.inspections?.map((ins) => (
                  <div key={ins._id} className="p-3 bg-slate-50 rounded border border-slate-200">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-medium text-sm">{ins.inspectionNo}</div>
                        <div className="text-xs text-slate-500">{ins.type} · {ins.inspector}</div>
                      </div>
                      <span className={`px-2 py-0.5 text-xs rounded border ${statusColorMap[ins.conclusion]}`}>{ins.conclusion}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">{formatDate(ins.inspectionDate)}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <AlertTriangle size={16} className="text-red-600" />
                NCR 不合格报告 ({batchTrace.ncrs?.length || 0})
              </h3>
              <div className="space-y-2 max-h-96 overflow-auto">
                {batchTrace.ncrs?.length === 0 ? (
                  <div className="text-center py-8 text-sm text-slate-400">无 NCR 记录</div>
                ) : (
                  batchTrace.ncrs.map((ncr) => (
                    <div key={ncr._id} className="p-3 bg-slate-50 rounded border border-slate-200">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-medium text-sm">{ncr.ncrNo}</div>
                          <div className="text-xs text-slate-500">{ncr.defectType} · {ncr.severity}</div>
                        </div>
                        <span className={`px-2 py-0.5 text-xs rounded border ${statusColorMap[ncr.status]}`}>{ncr.status}</span>
                      </div>
                      <div className="text-xs text-slate-600 mt-1 line-clamp-2">{ncr.problemDescription}</div>
                      <div className="text-xs text-slate-500 mt-1">{formatDate(ncr.reportedAt)}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="card">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <Wrench size={16} className="text-purple-600" />
                CAPA 纠正预防 ({batchTrace.capas?.length || 0})
              </h3>
              <div className="space-y-2 max-h-96 overflow-auto">
                {batchTrace.capas?.length === 0 ? (
                  <div className="text-center py-8 text-sm text-slate-400">无 CAPA 记录</div>
                ) : (
                  batchTrace.capas.map((capa) => (
                    <div key={capa._id} className="p-3 bg-slate-50 rounded border border-slate-200">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-medium text-sm">{capa.capaNo}</div>
                          <div className="text-xs text-slate-500">来源: {capa.sourceType}</div>
                        </div>
                        <span className={`px-2 py-0.5 text-xs rounded border ${statusColorMap[capa.status]}`}>{capa.status}</span>
                      </div>
                      <div className="text-xs text-slate-600 mt-1 line-clamp-2">{capa.problemStatement}</div>
                      {capa.verificationResult && (
                        <div className="mt-1">
                          <span className={`px-1.5 py-0.5 text-xs rounded border ${statusColorMap[capa.verificationResult]}`}>验证: {capa.verificationResult}</span>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
