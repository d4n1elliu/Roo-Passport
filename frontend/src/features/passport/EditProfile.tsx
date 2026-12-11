import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { AVATAR_STYLES, NAME_MAX, ProfileSchema, type Profile } from '../../api/schemas/profile';
import { Button, Card, Fieldset, TextField, Toolbar } from '../../components/ui';
import { PixelAvatar } from './PixelAvatar';
import { useSaveProfile } from './useProfile';

const DEFAULT_AVATAR = 'teal';

const styleName = (style: string): string => `${style.charAt(0).toUpperCase()}${style.slice(1)}`;

export function EditProfile({ name, avatar, onClose }: { name: string; avatar: string; onClose: () => void }) {
  const save = useSaveProfile(onClose);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Profile>({
    resolver: zodResolver(ProfileSchema),
    defaultValues: { name, avatar: AVATAR_STYLES.find((style) => style === avatar) ?? DEFAULT_AVATAR },
  });

  const submit = handleSubmit((profile) => {
    save.mutate(profile);
  });

  return (
    <Card title="Edit your Passport">
      <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-5">
        <TextField
          label="Your name"
          hint="Shown on your Passport and to organisers."
          maxLength={NAME_MAX}
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />

        <Fieldset legend="Choose your avatar" error={errors.avatar?.message}>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {AVATAR_STYLES.map((style) => (
              <label
                key={style}
                className="grid cursor-pointer justify-items-center gap-1.5 rounded-lg border border-line bg-white p-2 text-sm hover:bg-canvas has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-2 has-focus-visible:outline-accent"
              >
                <input type="radio" value={style} className="sr-only" {...register('avatar')} />
                <span className="w-10">
                  <PixelAvatar avatar={style} />
                </span>
                {styleName(style)}
              </label>
            ))}
          </div>
        </Fieldset>

        <div role="alert">
          {save.isError && (
            <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{save.error.message}</p>
          )}
        </div>

        <Toolbar>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save Passport'}
          </Button>
          <Button onClick={onClose}>Cancel</Button>
        </Toolbar>
      </form>
    </Card>
  );
}
