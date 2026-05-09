#!/usr/bin/env python3
"""Scaffold a lightweight AI-first repo harness."""

from __future__ import annotations

import argparse
from pathlib import Path

ROOT_MARKERS = {
    'generic': 'app or scripts',
    'python': 'Python packages, modules, or services',
    'node': 'applications, packages, or services',
    'research': 'experiments, notebooks, and datasets',
    'fullstack': 'frontend, backend, and shared packages',
}

CORE_TEMPLATES = [
    'AGENTS.md.template',
    'PROMPT.md.template',
    'PLANS.md.template',
    'docs/WORK_RECORDS.md.template',
    'docs/plans/active/.gitkeep.template',
    'docs/plans/completed/.gitkeep.template',
]

OPTIONAL_TEMPLATE_GROUPS = {
    'architecture': ['ARCHITECTURE.md.template'],
    'knowledge': ['docs/knowledge/README.md.template'],
    'artifacts': ['artifacts/README.md.template'],
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description='Bootstrap an AI-first project harness.')
    parser.add_argument('--root', required=True, help='Target repository root.')
    parser.add_argument('--project', required=True, help='Project name.')
    parser.add_argument('--mode', choices=['greenfield', 'retrofit'], default='greenfield')
    parser.add_argument('--stack', default='generic', help='Project stack label.')
    parser.add_argument('--force', action='store_true', help='Overwrite existing generated files.')
    parser.add_argument('--with-architecture', action='store_true', help='Generate ARCHITECTURE.md.')
    parser.add_argument('--with-knowledge', action='store_true', help='Generate docs/knowledge/README.md.')
    parser.add_argument('--with-artifacts', action='store_true', help='Generate artifacts/README.md.')
    return parser.parse_args()


def render_template(text: str, context: dict[str, str]) -> str:
    for key, value in context.items():
        text = text.replace('{{' + key + '}}', value)
    return text


def ensure_dirs(root: Path, include_knowledge: bool, include_artifacts: bool) -> None:
    base_dirs = [
        'docs/plans/active',
        'docs/plans/completed',
    ]
    if include_knowledge:
        base_dirs.append('docs/knowledge')
    if include_artifacts:
        base_dirs.append('artifacts')

    for rel in base_dirs:
        (root / rel).mkdir(parents=True, exist_ok=True)


def collect_templates(args: argparse.Namespace) -> list[str]:
    selected = list(CORE_TEMPLATES)
    if args.with_architecture:
        selected.extend(OPTIONAL_TEMPLATE_GROUPS['architecture'])
    if args.with_knowledge:
        selected.extend(OPTIONAL_TEMPLATE_GROUPS['knowledge'])
    if args.with_artifacts:
        selected.extend(OPTIONAL_TEMPLATE_GROUPS['artifacts'])
    return selected


def write_templates(template_root: Path, output_root: Path, template_paths: list[str], context: dict[str, str], force: bool) -> tuple[list[str], list[str]]:
    created: list[str] = []
    skipped: list[str] = []

    for rel in template_paths:
        template_path = template_root / rel
        target_relative = Path(rel[:-len('.template')])
        target_path = output_root / target_relative
        target_path.parent.mkdir(parents=True, exist_ok=True)

        if target_path.exists() and not force:
            skipped.append(str(target_relative))
            continue

        content = render_template(template_path.read_text(encoding='utf-8'), context)
        target_path.write_text(content, encoding='utf-8')
        created.append(str(target_relative))

    return created, skipped


def main() -> int:
    args = parse_args()
    skill_root = Path(__file__).resolve().parent.parent
    template_root = skill_root / 'templates'
    output_root = Path(args.root).resolve()
    output_root.mkdir(parents=True, exist_ok=True)

    stack = args.stack.lower()
    context = {
        'PROJECT_NAME': args.project,
        'STACK': stack,
        'MODE': args.mode,
        'PRIMARY_SURFACE': ROOT_MARKERS.get(stack, ROOT_MARKERS['generic']),
    }

    ensure_dirs(output_root, include_knowledge=args.with_knowledge, include_artifacts=args.with_artifacts)
    selected_templates = collect_templates(args)
    created, skipped = write_templates(template_root, output_root, selected_templates, context, args.force)

    print(f'Bootstrapped harness for {args.project} at {output_root}')
    print('Profile: minimal default')
    if args.with_architecture or args.with_knowledge or args.with_artifacts:
        print('Optional layers enabled:')
        if args.with_architecture:
            print('  - architecture')
        if args.with_knowledge:
            print('  - knowledge')
        if args.with_artifacts:
            print('  - artifacts')
    if created:
        print('Created:')
        for item in created:
            print(f'  - {item}')
    if skipped:
        print('Skipped existing files:')
        for item in skipped:
            print(f'  - {item}')

    return 0


if __name__ == '__main__':
    raise SystemExit(main())
