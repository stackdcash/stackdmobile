import { useNavigate } from 'react-router-dom';
import { IconChevronLeft, IconX } from '@tabler/icons-react';
import { Logo } from '../components/shared/Logo';
import { GoPlus } from '../components/upgrade/GoPlus';

export function Upgrade() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto min-h-svh w-full max-w-lg px-6 pb-10 pt-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Back"
          onClick={() => navigate(-1)}
          className="flex h-9 w-9 items-center justify-center rounded-full text-white"
        >
          <IconChevronLeft size={24} />
        </button>
        <Logo size="sm" />
        <button
          type="button"
          aria-label="Close"
          onClick={() => navigate('/home')}
          className="flex h-9 w-9 items-center justify-center rounded-full text-faint"
        >
          <IconX size={20} />
        </button>
      </div>

      <div className="mt-8">
        <GoPlus />
      </div>
    </div>
  );
}
