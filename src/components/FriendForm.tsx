'use client';

import * as React from 'react';

import { MemojiCapture } from '@/components/memoji/MemojiCapture';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { Stage } from '@/components/ui/Stage';
import { getProvider } from '@/lib/data';
import { saveAvatar } from '@/lib/data/avatar';
import { blobToDataUrl, normalizeAvatar } from '@/lib/image';
import { FRIEND_CATEGORIES, type Friend } from '@/lib/types';

const MAX_PHOTOS = 4;

export function FriendForm({
  friend,
  onSaved,
  onCancel,
}: {
  friend?: Friend | null;
  onSaved: (friend: Friend) => void;
  onCancel?: () => void;
}) {
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(friend?.avatar_url ?? null);
  const [photos, setPhotos] = React.useState<string[]>(friend?.photos ?? []);
  const [showCapture, setShowCapture] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleMemoji(png: Blob) {
    setError(null);
    try {
      setAvatarUrl(await saveAvatar(png));
      setShowCapture(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save that image.');
    }
  }

  async function handlePhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, MAX_PHOTOS - photos.length);
    e.target.value = '';
    try {
      // Downscaled before storing — four full-size photos would blow the
      // localStorage budget on their own.
      const encoded = await Promise.all(
        files.map(async (file) => blobToDataUrl(await normalizeAvatar(file, 320))),
      );
      setPhotos((prev) => [...prev, ...encoded].slice(0, MAX_PHOTOS));
    } catch {
      setError('One of those images could not be read.');
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const form = new FormData(e.currentTarget);
    const budgetRaw = String(form.get('budget') ?? '').trim();

    const payload = {
      name: String(form.get('name')).trim(),
      category: String(form.get('category')) as Friend['category'],
      mbti: String(form.get('mbti') ?? '').trim().toUpperCase() || null,
      fun_facts: String(form.get('fun_facts') ?? '').trim() || null,
      birthday: String(form.get('birthday')),
      budget: budgetRaw ? Number(budgetRaw) : null,
      phone: String(form.get('phone') ?? '').trim() || null,
      email: String(form.get('email') ?? '').trim() || null,
      avatar_url: avatarUrl,
      photos,
      linked_user_id: null,
    };

    try {
      const provider = getProvider();
      onSaved(
        friend
          ? await provider.updateFriend(friend.id, payload)
          : await provider.createFriend(payload),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="flex items-center gap-5 rounded-tile bg-surface p-5">
        <span className="grid size-[72px] shrink-0 place-items-center">
          <Stage face="🙂" faceImage={avatarUrl} faceSize="66px" />
        </span>
        <div>
          <p className="text-[15px] font-semibold tracking-tight">Their Memoji</p>
          <p className="mt-0.5 text-[13px] leading-snug text-ink-2">
            On iPhone, tap the box and pick one from the emoji keyboard.
          </p>
          <button
            type="button"
            onClick={() => setShowCapture((v) => !v)}
            className="mt-1.5 text-[13.5px] underline underline-offset-4"
          >
            {showCapture ? 'Hide' : avatarUrl ? 'Replace' : 'Add one'}
          </button>
        </div>
      </div>

      {showCapture && <MemojiCapture onCapture={handleMemoji} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">
          <Input name="name" required defaultValue={friend?.name} placeholder="Mei Chen" />
        </Field>
        <Field label="Relationship">
          <Select name="category" defaultValue={friend?.category ?? 'Friend'}>
            {FRIEND_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Birthday">
          <Input type="date" name="birthday" required defaultValue={friend?.birthday} />
        </Field>
        <Field label="MBTI" hint="optional">
          <Input name="mbti" maxLength={4} defaultValue={friend?.mbti ?? ''} placeholder="INFP" />
        </Field>
      </div>

      <Field label="Fun facts / TMI" hint="the more specific, the better the gift">
        <Textarea
          name="fun_facts"
          defaultValue={friend?.fun_facts ?? ''}
          placeholder="Collects vinyl, keeps killing succulents, drinks oat lattes, half-finishes every crossword"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Gift budget" hint="USD">
          <Input type="number" name="budget" min={0} defaultValue={friend?.budget ?? ''} placeholder="50" />
        </Field>
        <Field label="Phone" hint="optional">
          <Input type="tel" name="phone" defaultValue={friend?.phone ?? ''} />
        </Field>
        <Field label="Email" hint="optional">
          <Input type="email" name="email" defaultValue={friend?.email ?? ''} />
        </Field>
      </div>

      <Field label="Photos" hint={`${photos.length}/${MAX_PHOTOS}`}>
        <div className="flex flex-wrap items-center gap-2">
          {photos.map((src, i) => (
            <span key={i} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="size-[70px] rounded-inner object-cover" />
              <button
                type="button"
                onClick={() => setPhotos((prev) => prev.filter((_, j) => j !== i))}
                aria-label="Remove photo"
                className="absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-ink text-[11px] text-white"
              >
                ✕
              </button>
            </span>
          ))}
          {photos.length < MAX_PHOTOS && (
            <label className="grid size-[70px] cursor-pointer place-items-center rounded-inner border border-dashed border-hairline text-[22px] text-ink-3 transition-colors hover:border-ink">
              +
              <input type="file" accept="image/*" multiple className="sr-only" onChange={handlePhotos} />
            </label>
          )}
        </div>
      </Field>

      {error && <p className="text-[14px] text-danger">{error}</p>}

      <div className="flex gap-3">
        <Button type="submit" loading={saving} className="flex-1">
          {friend ? 'Save changes' : 'Save friend & get suggestions'}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
