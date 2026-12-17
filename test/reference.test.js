import test from 'node:test'
import assert from 'node:assert/strict'
import { lessons } from '../src/lessons.js'
import { renderReference } from '../src/reference.js'

test('本章命令只显示选中的命令，保留同名命令的不同用法', () => {
  const lesson = lessons.find(l => l.access)
  const filtered = renderReference(lesson, 'curl')
  assert.match(filtered, /<code>curl -I http:/)
  assert.match(filtered, /<code>curl -I --connect-timeout/)
  assert.doesNotMatch(filtered, /<strong>pwd|连接被拒绝/)
  const all = renderReference(lesson)
  assert.match(all, /<strong>pwd/)
  assert.match(all, /连接被拒绝/)
})

test('命令速查按当前练习加载示例，不沿用其他章节的排查说明', () => {
  for (const lesson of lessons.filter(l => l.practice)) {
    const html = renderReference(lesson)
    assert.doesNotMatch(html, /浏览器打不开目标 IP/)
    for (const { example } of lesson.practice.views) {
      assert.ok(html.includes('<code>' + example + '</code>'), example)
    }
  }
})
