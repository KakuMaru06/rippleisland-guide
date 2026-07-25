import type { CollectionEntry } from 'astro:content';
import { base } from './paths';

// マルチプレイ専用ステージは /stages/multi/<slug>/、
// ストーリー・サブストーリーは /stages/<slug>/ と URL を分けている。

export function isMultiStage(entry: CollectionEntry<'stages'>) {
  return entry.data.episode === 'multi';
}

/**
 * 連続ステージ（フェーズが続けて進む）かどうか。
 * マルチ専用のほか、ストーリー側にも例外的に連続ステージがある（例: 登場ゲロゲール）。
 */
export function isContinuousStage(entry: CollectionEntry<'stages'>) {
  return (entry.data.phases?.length ?? 0) > 0;
}

export function phaseCount(entry: CollectionEntry<'stages'>) {
  return entry.data.phases?.length ?? 0;
}

export function stageHref(entry: CollectionEntry<'stages'>) {
  return isMultiStage(entry)
    ? `${base}/stages/multi/${entry.slug}/`
    : `${base}/stages/${entry.slug}/`;
}

/** ステージ一覧（戻り先・ナビのアクティブ判定に使う） */
export function stageIndexHref(entry: CollectionEntry<'stages'>) {
  return isMultiStage(entry) ? `${base}/stages/multi/` : `${base}/stages/`;
}
