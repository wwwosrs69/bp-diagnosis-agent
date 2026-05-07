# Frontend Smoke Checklist

Use this checklist when validating that the visible workbench actions still behave correctly in a real browser.

## Main flow

1. Upload a `txt` or `pdf` BP document.
2. Confirm file name, character count, and preview update.
3. Run `开始分析`.
4. Confirm the sidebar shows:
   - summary verdict
   - radar score
   - issues
   - rewrite actions
5. Expand:
   - `三层评分明细`
   - `红旗与缺失项`
   - `一致性检查`
   - `关注点与提问`
6. Edit the source text.
7. Confirm:
   - stale warning appears
   - `下载报告` disabled
   - `发起追问` disabled
8. Re-run analysis.
9. Switch between `比赛模式` and `融资模式`.
10. Confirm the right sidebar copy changes with the selected mode.

## Guardrails that should hold

- While `解析中 / 分析中 / 追问中 / 导出中`, upload and mode switching should be unavailable.
- While `reading`, source text should not be editable.
- Stale results should never allow follow-up or report download.
- Re-uploading the same file should still work.
