# THREATSAGE — HOTFIX: Sidebar Branding Typography
**Status:** PENDING
**Type:** UI Fix — Sidebar brand byline
**Priority:** LOW

---

## CURRENT STATE
"by abhinav kadam" is showing in lowercase with default serif font.

## REQUIRED CHANGE

Update the brand byline to:
- Text: `by Abhinav Kadam` (title case)
- Font: `'Agency FB', 'Arial Narrow', Arial, sans-serif`
- Style: keep it small, keep the italic, slightly brighter than current

Find the sidebar brand byline element and update:

```tsx
<span
  style={{
    fontFamily: "'Agency FB', 'Arial Narrow', Arial, sans-serif",
    fontSize: '11px',
    letterSpacing: '0.06em',
    color: '#a1a1aa',        // zinc-400 — slightly brighter
    fontStyle: 'italic',
    marginTop: '2px',
    paddingLeft: '2px',
  }}
>
  by Abhinav Kadam
</span>
```

If using Tailwind className, override font-family via inline style since Agency FB is not a Tailwind default:

```tsx
<span
  className="text-[11px] text-zinc-400 italic tracking-wide pl-0.5 mt-0.5"
  style={{ fontFamily: "'Agency FB', 'Arial Narrow', Arial, sans-serif" }}
>
  by Abhinav Kadam
</span>
```

---

## ACCEPTANCE CRITERIA

- [ ] Text reads "by Abhinav Kadam" — title case, not all lowercase
- [ ] Font is Agency FB (falls back to Arial Narrow → Arial)
- [ ] Slightly brighter than before (zinc-400 not zinc-500)
- [ ] Italic style retained
- [ ] No layout shift in sidebar
- [ ] No TypeScript errors

---
**HOTFIX COMPLETE**
