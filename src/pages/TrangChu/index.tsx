import React from 'react';
import { Card, Row, Col, Typography, Tag, Button } from 'antd';
import { PlayCircleOutlined, TrophyOutlined } from '@ant-design/icons';
import { history } from 'umi';

const { Title, Text } = Typography;

const PRIMARY_COLOR = '#D93523';

function readStorageNumber(key: string): number | null {
	try {
		const raw = localStorage.getItem(key);
		if (!raw) return null;
		const parsed = parseInt(raw, 10);
		return Number.isNaN(parsed) ? null : parsed;
	} catch {
		return null;
	}
}

function readDoanSoHighScore(): number | null {
	try {
		const raw = localStorage.getItem('doanso_stats_v2');
		if (!raw) return null;
		const parsed = JSON.parse(raw);
		return typeof parsed?.highScore === 'number' && parsed.highScore > 0 ? parsed.highScore : null;
	} catch {
		return null;
	}
}

const TrangChu: React.FC = () => {
	const games = [
		{
			title: 'Cờ Vua (Chess)',
			emoji: '♟️',
			path: '/chess',
			tag: 'AI 400–2800 ELO',
			tagColor: 'volcano',
			desc: 'Đấu với Bot AI hiệu chỉnh theo ELO, thanh đánh giá thế cờ, đi lại & xoay bàn cờ.',
			stat: null as string | null,
		},
		{
			title: 'Pac-Man 1980',
			emoji: '🟡',
			path: '/pacman',
			tag: 'Arcade Chuẩn Gốc',
			tagColor: 'gold',
			desc: 'Mê cung 28×31 chuẩn Namco, 4 ma AI riêng biệt, Power Pellet, trái cây thưởng & âm thanh retro.',
			stat: readStorageNumber('pacman_arcade_hi') ? `Kỷ lục: ${readStorageNumber('pacman_arcade_hi')}` : null,
		},
		{
			title: 'Dinorun',
			emoji: '🦖',
			path: '/khung-long',
			tag: '60fps Canvas',
			tagColor: 'green',
			desc: 'Khủng long vượt xương rồng & thằn lằn bay, chu kỳ Ngày/Đêm tự động & tăng tốc dần.',
			stat: readStorageNumber('dino_high_score') ? `Kỷ lục: ${readStorageNumber('dino_high_score')}` : null,
		},
		{
			title: 'Flappy Bird',
			emoji: '🐦',
			path: '/flappy-bird',
			tag: '3 Độ Khó',
			tagColor: 'cyan',
			desc: 'Bay qua ống cống 3D, săn huy chương Đồng/Bạc/Vàng/Bạch kim & chế độ ống di chuyển.',
			stat: readStorageNumber('flappy_high_score') ? `Kỷ lục: ${readStorageNumber('flappy_high_score')}` : null,
		},
		{
			title: 'Slot Machine',
			emoji: '🎰',
			path: '/slot-machine',
			tag: 'Turbo & Auto',
			tagColor: 'red',
			desc: 'Máy quay 3 cuộn, bảng trả thưởng, ngân hàng nhà cái & danh sách cheat code ẩn.',
			stat: readStorageNumber('slot_balance') ? `Số dư: $${readStorageNumber('slot_balance')}` : null,
		},
		{
			title: 'Đoán Số',
			emoji: '🔢',
			path: '/doan-so',
			tag: '4 Mức Độ',
			tagColor: 'blue',
			desc: 'Thu hẹp phạm vi trực quan, chỉ báo Nóng/Lạnh, gợi ý thông minh & tìm kiếm nhị phân.',
			stat: readDoanSoHighScore() ? `Điểm cao: ${readDoanSoHighScore()}` : null,
		},
		{
			title: 'Kéo Búa Bao',
			emoji: '✊',
			path: '/keo-bua-bao',
			tag: 'AI Đọc Bài',
			tagColor: 'purple',
			desc: 'Chế độ Tự do / BO3 / BO5, AI học thói quen ra tay, phím tắt 1-2-3 & thống kê chi tiết.',
			stat: null as string | null,
		},
	];

	return (
		<div style={{ padding: '20px', background: '#f5f5f5', minHeight: 'calc(100vh - 60px)' }}>
			<div style={{ maxWidth: 1120, margin: '0 auto' }}>
				<Card
					bordered={false}
					style={{
						marginBottom: 20,
						borderRadius: 10,
						borderTop: `4px solid ${PRIMARY_COLOR}`,
						boxShadow: '0 6px 20px rgba(0,0,0,0.06)',
					}}
				>
					<Title level={3} style={{ margin: 0 }}>
						🎮 WEB GAME SANDBOX
					</Title>
					<Text type='secondary'>
						Bộ sưu tập 7 mini-game tương tác viết bằng React, TypeScript &amp; HTML5 Canvas — chọn một trò chơi bên dưới để bắt đầu ngay.
					</Text>
				</Card>

				<Row gutter={[16, 16]}>
					{games.map((g) => (
						<Col xs={24} sm={12} lg={8} key={g.path}>
							<Card
								hoverable
								bordered={false}
								onClick={() => history.push(g.path)}
								style={{
									height: '100%',
									borderRadius: 10,
									boxShadow: '0 4px 14px rgba(0,0,0,0.05)',
									display: 'flex',
									flexDirection: 'column',
								}}
								bodyStyle={{ display: 'flex', flexDirection: 'column', flex: 1, padding: 18 }}
							>
								<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
									<span style={{ fontSize: 30, lineHeight: 1 }}>{g.emoji}</span>
									<Tag color={g.tagColor} style={{ marginRight: 0 }}>
										{g.tag}
									</Tag>
								</div>
								<Title level={5} style={{ margin: '0 0 6px' }}>
									{g.title}
								</Title>
								<Text type='secondary' style={{ fontSize: 13, flex: 1 }}>
									{g.desc}
								</Text>
								<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
									{g.stat ? (
										<Tag icon={<TrophyOutlined />} color='default' style={{ marginRight: 0 }}>
											{g.stat}
										</Tag>
									) : (
										<span />
									)}
									<Button
										type='primary'
										size='small'
										icon={<PlayCircleOutlined />}
										style={{ backgroundColor: PRIMARY_COLOR, borderColor: PRIMARY_COLOR }}
									>
										Chơi ngay
									</Button>
								</div>
							</Card>
						</Col>
					))}
				</Row>
			</div>
		</div>
	);
};

export default TrangChu;
