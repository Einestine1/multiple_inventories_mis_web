import { useEffect, useState } from 'react'
import { Card, Row, Col, Typography, Tag, Space, Table, Tabs, Button } from 'antd'
import { AppstoreOutlined, InboxOutlined, ArrowUpOutlined, ArrowDownOutlined, WarningOutlined, GlobalOutlined, ReloadOutlined } from '@ant-design/icons'
import { useAppConfig } from '../context/AppConfigContext.jsx'
import * as api from '../api/index.js'

const { Title, Text } = Typography
const CARD_STYLE = { borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }

const MOV_COLUMNS = [
  { title: 'Item', key: 'item', render: (_, r) => <div><Text strong>{r.item_name}</Text><div><Text type="secondary" style={{ fontSize: 11 }}>#{r.sku}</Text></div></div> },
  { title: 'Type', dataIndex: 'type', key: 'type', width: 80, render: t => t === 'in' ? <Tag icon={<ArrowDownOutlined />} color="success">In</Tag> : <Tag icon={<ArrowUpOutlined />} color="error">Out</Tag> },
  { title: 'Qty', dataIndex: 'quantity', key: 'quantity', width: 70, align: 'right' },
  { title: 'Date', dataIndex: 'date', key: 'date', width: 110 },
]

function StatCard({ title, value, color, icon }) {
  return (
    <Card style={CARD_STYLE}>
      <Space>
        <div style={{ fontSize: 28, color }}>{icon}</div>
        <div>
          <Text type="secondary" style={{ fontSize: 12 }}>{title}</Text>
          <div><Text strong style={{ fontSize: 22, color }}>{value}</Text></div>
        </div>
      </Space>
    </Card>
  )
}

function LocalTab({ stats, loading }) {
  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Row gutter={16}>
        <Col span={6}><StatCard title="Total Items" value={stats?.totalItems ?? 0} color="#1677ff" icon={<AppstoreOutlined />} /></Col>
        <Col span={6}><StatCard title="Total Units" value={stats?.totalUnits ?? 0} color="#52c41a" icon={<InboxOutlined />} /></Col>
        <Col span={6}><StatCard title="Today In" value={stats?.todayIn ?? 0} color="#52c41a" icon={<ArrowDownOutlined />} /></Col>
        <Col span={6}><StatCard title="Today Out" value={stats?.todayOut ?? 0} color="#ff4d4f" icon={<ArrowUpOutlined />} /></Col>
      </Row>
      {stats?.lowStock?.length > 0 && (
        <Card style={CARD_STYLE} title={<Space><WarningOutlined style={{ color: '#faad14' }} /><Text>Low Stock Alerts</Text></Space>} size="small">
          {stats.lowStock.map(i => (
            <div key={i.sku} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f0f0f0' }}>
              <Text>{i.name} <Text type="secondary">#{i.sku}</Text></Text>
              <Tag color={i.quantity === 0 ? 'red' : 'orange'}>{i.quantity} / {i.min_stock_level} min</Tag>
            </div>
          ))}
        </Card>
      )}
      <Card style={CARD_STYLE} title="Today's Movements" size="small">
        <Table dataSource={stats?.recentMovements || []} columns={MOV_COLUMNS} rowKey="id" loading={loading} pagination={false} size="small" locale={{ emptyText: 'No movements today' }} />
      </Card>
    </Space>
  )
}

function GlobalTab({ stats, loading }) {
  const gcols = [
    { title: 'Item', key: 'item', render: (_, r) => <div><Text strong>{r.item_name}</Text><div><Text type="secondary" style={{ fontSize: 11 }}>#{r.sku}</Text></div></div> },
    { title: 'Type', dataIndex: 'type', key: 'type', width: 80, render: t => t === 'in' ? <Tag icon={<ArrowDownOutlined />} color="success">In</Tag> : <Tag icon={<ArrowUpOutlined />} color="error">Out</Tag> },
    { title: 'Qty', dataIndex: 'quantity', key: 'quantity', width: 70, align: 'right' },
    { title: 'Platform', dataIndex: 'platform', key: 'platform', width: 100, render: v => v ? <Tag color="blue">{v}</Tag> : '—' },
    { title: 'Date', dataIndex: 'date', key: 'date', width: 110 },
  ]
  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Row gutter={16}>
        <Col span={8}><StatCard title="Total Units" value={stats?.globalTotalUnits ?? 0} color="#1677ff" icon={<GlobalOutlined />} /></Col>
        <Col span={8}><StatCard title="Today In" value={stats?.globalTodayIn ?? 0} color="#52c41a" icon={<ArrowDownOutlined />} /></Col>
        <Col span={8}><StatCard title="Today Out" value={stats?.globalTodayOut ?? 0} color="#ff4d4f" icon={<ArrowUpOutlined />} /></Col>
      </Row>
      {stats?.globalLowStock?.length > 0 && (
        <Card style={CARD_STYLE} title={<Space><WarningOutlined style={{ color: '#faad14' }} /><Text>Low Stock Alerts</Text></Space>} size="small">
          {stats.globalLowStock.map(i => (
            <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f0f0f0' }}>
              <Text>{i.name} <Text type="secondary">#{i.sku}</Text></Text>
              <Tag color={i.quantity === 0 ? 'red' : 'orange'}>{i.quantity} / {i.global_min_stock_level} min</Tag>
            </div>
          ))}
        </Card>
      )}
      <Card style={CARD_STYLE} title="Today's Global Movements" size="small">
        <Table dataSource={stats?.globalRecentMovements || []} columns={gcols} rowKey="id" loading={loading} pagination={false} size="small" locale={{ emptyText: 'No movements today' }} />
      </Card>
    </Space>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const { localStockLabel, globalStockLabel } = useAppConfig()

  const fetchStats = async () => {
    setLoading(true)
    const r = await api.getDashboardStats()
    if (r.success) setStats(r.data)
    setLoading(false)
  }

  useEffect(() => { fetchStats() }, [])

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title level={4} style={{ margin: 0 }}>Dashboard</Title>
        <Button icon={<ReloadOutlined />} onClick={fetchStats} loading={loading}>Refresh</Button>
      </div>
      <Tabs defaultActiveKey="local" items={[
        { key: 'local',  label: <Space><InboxOutlined />{localStockLabel}</Space>,  children: <LocalTab  stats={stats} loading={loading} /> },
        { key: 'global', label: <Space><GlobalOutlined />{globalStockLabel}</Space>, children: <GlobalTab stats={stats} loading={loading} /> },
      ]} />
    </Space>
  )
}
