import { type Visibility, visibilityLabels, visibilityOptions } from '@/constants/visibility';

export default function VisibilityField({
  value,
  onChange,
}: {
  value: Visibility;
  onChange: (value: Visibility) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-lg font-semibold">공개 범위</legend>
      <div className="flex flex-wrap gap-x-6">
        {visibilityOptions.map((scope) => (
          <label key={scope} className="flex min-h-11 cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="visibility"
              value={scope}
              checked={scope === value}
              onChange={() => onChange(scope)}
              className="accent-primary size-4"
            />
            {visibilityLabels[scope]}
          </label>
        ))}
      </div>
      {value !== 'public' && (
        <p className="text-foreground text-sm">
          {value === 'friends'
            ? '관리자와 친구로 지정한 회원만 읽을 수 있습니다.'
            : '관리자만 읽을 수 있습니다.'}
        </p>
      )}
    </fieldset>
  );
}
