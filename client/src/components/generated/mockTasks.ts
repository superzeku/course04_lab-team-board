export interface GeneratedTask {
  id: number;
  title: string;
  status: 'todo' | 'doing' | 'done';
  priority: 'low' | 'medium' | 'high';
  assignee: string | null;
}

export const MOCK_TASKS: GeneratedTask[] = [
  {
    id: 1,
    title: 'Hoàn thiện kiểm thử API lọc nhiệm vụ theo độ ưu tiên và người phụ trách',
    status: 'todo',
    priority: 'high',
    assignee: 'Nguyễn Minh Anh',
  },
  {
    id: 2,
    title: 'Thiết kế mini design system với bảng màu teal và thang khoảng cách chuẩn',
    status: 'doing',
    priority: 'high',
    assignee: 'Trần Quốc Bảo',
  },
  {
    id: 3,
    title: 'Kiểm tra tương phản màu sắc Lighthouse Accessibility trên màn hình 375px',
    status: 'doing',
    priority: 'medium',
    assignee: 'Lê Thu Hà',
  },
  {
    id: 4,
    title: 'Chuẩn bị kịch bản demo MVP 3 phút và dữ liệu mẫu tiếng Việt có dấu',
    status: 'todo',
    priority: 'low',
    assignee: null,
  },
  {
    id: 5,
    title: 'Thiết lập GitHub Actions CI chạy lint, unit test và Playwright E2E',
    status: 'done',
    priority: 'medium',
    assignee: 'Phạm Đức Huy',
  },
];
