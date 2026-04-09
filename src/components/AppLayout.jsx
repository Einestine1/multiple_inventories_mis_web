import { useState } from 'react'
import { Layout, Menu, Avatar, Dropdown, Typography, Space } from 'antd'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
  DashboardOutlined, AppstoreOutlined, InboxOutlined,
  DollarOutlined, UserOutlined, SettingOutlined,
  LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined,
  TagsOutlined, ShopOutlined, GlobalOutlined, BarChartOutlined, SendOutlined,
} from '@ant-design/icons'
import { useAuth } from '../context/AuthContext.jsx'
import { useAppConfig } from '../context/AppConfigContext.jsx'

const { Sider, Header, Content } = Layout
const { Text } = Typography

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const { user, logout } = useAuth()
  const { appName, appSubtitle, localStockLabel, globalStockLabel } = useAppConfig()
  const navigate = useNavigate()
  const location = useLocation()

  const selectedKey = '/' + location.pathname.split('/')[1]
  const isAdmin = user?.role === 'admin'
  const isDataEntry = user?.role === 'data_entry'

  const menuItems = isDataEntry ? [
    { key: '/global-stock', icon: <GlobalOutlined />, label: globalStockLabel },
  ] : [
    { key: '/', icon: <DashboardOutlined />, label: 'Dashboard' },
    { type: 'divider' },
    { key: '/items', icon: <AppstoreOutlined />, label: 'Items' },
    { key: '/categories', icon: <TagsOutlined />, label: 'Categories' },
    { key: '/makers', icon: <ShopOutlined />, label: 'Makers' },
    { key: '/stock', icon: <InboxOutlined />, label: localStockLabel },
    { key: '/global-stock', icon: <GlobalOutlined />, label: globalStockLabel },
    { key: '/shipments', icon: <SendOutlined />, label: 'Shipments' },
    { key: '/reports', icon: <BarChartOutlined />, label: 'Reports' },
    { key: '/profit', icon: <DollarOutlined />, label: 'Profit' },
    { type: 'divider' },
    ...(isAdmin ? [
      { key: '/users', icon: <UserOutlined />, label: 'Users' },
      { key: '/settings', icon: <SettingOutlined />, label: 'Settings' },
    ] : []),
  ]

  const userMenu = {
    items: [
      {
        key: 'profile', disabled: true,
        label: <span><strong>{user?.full_name || user?.username}</strong><br /><Text type="secondary" style={{ fontSize: 11 }}>{user?.role?.toUpperCase()}</Text></span>,
      },
      { type: 'divider' },
      { key: 'logout', icon: <LogoutOutlined />, label: 'Logout', danger: true },
    ],
    onClick: ({ key }) => { if (key === 'logout') logout() },
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible collapsed={collapsed} trigger={null}
        width={220} theme="dark"
        style={{ position: 'fixed', height: '100vh', left: 0, top: 0, bottom: 0, zIndex: 100, overflow: 'auto' }}
      >
        <div style={{ padding: collapsed ? '16px 8px' : '16px', borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: 8 }}>
          {!collapsed && (
            <>
              <div style={{ color: '#fff', fontWeight: 700, fontSize: 14, lineHeight: 1.3 }}>{appName}</div>
              <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: 11 }}>{appSubtitle}</div>
            </>
          )}
        </div>
        <Menu
          theme="dark" mode="inline" selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>

      <Layout style={{ marginLeft: collapsed ? 80 : 220, transition: 'margin-left 0.2s' }}>
        <Header style={{ background: '#fff', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', position: 'sticky', top: 0, zIndex: 99 }}>
          <Space>
            {collapsed
              ? <MenuUnfoldOutlined onClick={() => setCollapsed(false)} style={{ fontSize: 18, cursor: 'pointer' }} />
              : <MenuFoldOutlined   onClick={() => setCollapsed(true)}  style={{ fontSize: 18, cursor: 'pointer' }} />}
          </Space>
          <Dropdown menu={userMenu} placement="bottomRight">
            <Space style={{ cursor: 'pointer' }}>
              <Avatar style={{ background: '#1677ff' }}>{(user?.full_name || user?.username || '?')[0].toUpperCase()}</Avatar>
              <Text strong>{user?.full_name || user?.username}</Text>
            </Space>
          </Dropdown>
        </Header>

        <Content style={{ padding: 24, minHeight: 'calc(100vh - 64px)' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
