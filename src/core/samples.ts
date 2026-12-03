import type { ConcreteFormat } from './types'

export interface SampleDataset {
  id: string
  label: string
  format: ConcreteFormat
  fileName: string
  description: string
  content: string
}

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: 'nested-json',
    label: '巢狀 JSON（訂單 API 回應）',
    format: 'json',
    fileName: 'orders',
    description: '含巢狀物件與陣列的 JSON，適合測試扁平化（Flatten）轉 CSV / Excel',
    content: JSON.stringify(
      [
        {
          orderId: 'ORD-2026-001',
          createdAt: '2026-12-01T09:30:00Z',
          customer: {
            name: '王小明',
            email: 'ming@example.com',
            tier: 'VIP',
          },
          shipping: {
            city: '台北市',
            district: '信義區',
          },
          amount: 4580,
          paid: true,
          tags: ['急件', '電子發票'],
        },
        {
          orderId: 'ORD-2026-002',
          createdAt: '2026-12-01T14:15:00Z',
          customer: {
            name: '陳怡君',
            email: 'yichun@example.com',
            tier: 'Standard',
          },
          shipping: {
            city: '台中市',
            district: '西屯區',
          },
          amount: 1290,
          paid: false,
          tags: ['一般配送'],
        },
        {
          orderId: 'ORD-2026-003',
          createdAt: '2026-12-02T18:45:00Z',
          customer: {
            name: '林志豪',
            email: 'chihhao@example.com',
            tier: 'VIP',
          },
          shipping: {
            city: '高雄市',
            district: '鼓山區',
          },
          amount: 8900,
          paid: true,
          tags: ['禮品包裝', '電子發票'],
        },
      ],
      null,
      2
    ),
  },
  {
    id: 'csv-cjk',
    label: 'CSV（員工名單・含中文與逗號）',
    format: 'csv',
    fileName: 'employees',
    description: '標準 CSV 含引號跳脫、中文欄位與數字/布林型別',
    content: `id,name,department,role,salary,remote,note
101,張雅婷,Platform Engineering,Senior Backend Engineer,95000,true,"負責 API Gateway, 認證服務"
102,李冠宇,Frontend Core,Staff Frontend Engineer,108000,true,"Vue 3 / TypeScript 架構"
103,周柏翰,Data Infrastructure,Data Engineer,88000,false,"ETL Pipeline 維護"
104,吳佳穎,Product Design,UI/UX Designer,76000,true,"Design System 規範"
105,黃俊傑,Platform Engineering,DevOps Engineer,98000,false,"Kubernetes, CI/CD"`,
  },
  {
    id: 'flat-csv-unflatten',
    label: '扁平化 CSV（可測試 Unflatten 還原巢狀）',
    format: 'csv',
    fileName: 'users_flat',
    description: '點分隔標題（user.name, address.city），開啟「還原巢狀」即可轉回階層 JSON',
    content: `id,user.name,user.role,address.city,address.zip,skills.0,skills.1
1,Alice Lin,Admin,Taipei,110,TypeScript,Vue
2,Bob Chen,Developer,Hsinchu,300,Go,PostgreSQL
3,Carol Wu,SRE,Kaohsiung,804,Kubernetes,Terraform`,
  },
  {
    id: 'xml-catalog',
    label: 'XML（技術書籍目錄）',
    format: 'xml',
    fileName: 'books',
    description: '標準結構化 XML，自動擷取重複子節點',
    content: `<?xml version="1.0" encoding="UTF-8"?>
<catalog>
  <book>
    <isbn>978-0132350884</isbn>
    <title>Clean Code</title>
    <author>Robert C. Martin</author>
    <year>2008</year>
    <price>1280</price>
    <inStock>true</inStock>
  </book>
  <book>
    <isbn>978-1449373320</isbn>
    <title>Designing Data-Intensive Applications</title>
    <author>Martin Kleppmann</author>
    <year>2017</year>
    <price>1650</price>
    <inStock>true</inStock>
  </book>
  <book>
    <isbn>978-0201633610</isbn>
    <title>Design Patterns</title>
    <author>Erich Gamma</author>
    <year>1994</year>
    <price>1420</price>
    <inStock>false</inStock>
  </book>
</catalog>`,
  },
  {
    id: 'tsv-metrics',
    label: 'TSV（服務效能報表）',
    format: 'tsv',
    fileName: 'service_metrics',
    description: '從 Excel / Google Sheets 直接複製的 Tab 分隔資料',
    content: `service\tenv\tp95_ms\terror_rate\trps\thealthy
auth-api\tprod\t42.5\t0.02\t1840\ttrue
billing-worker\tprod\t185.2\t0.15\t420\ttrue
search-index\tprod\t310.8\t1.24\t960\tfalse
notification-svc\tstaging\t28.1\t0.00\t150\ttrue`,
  },
  {
    id: 'markdown-table',
    label: 'Markdown Table（API 端點清冊）',
    format: 'markdown',
    fileName: 'api_endpoints',
    description: 'GFM Markdown 表格，可快速轉成 JSON / CSV / SQL',
    content: `| method | path | auth | rate_limit | deprecated |
| --- | --- | --- | ---: | :---: |
| GET | /api/v1/users | Bearer | 120 | false |
| POST | /api/v1/orders | Bearer | 60 | false |
| DELETE | /api/v1/sessions | Cookie | 30 | false |
| GET | /api/v1/legacy/report | ApiKey | 10 | true |`,
  },
]
