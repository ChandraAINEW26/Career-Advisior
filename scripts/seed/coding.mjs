// 30 coding problems. Expected outputs are computed by running the reference JS solution,
// so test cases are guaranteed consistent with the stated behaviour.
import { pad } from './lib.mjs';

// [slug, title, difficulty, topics, description, examples[[in,out,why]], constraints, fn, params[[name,type]], ret, jsSource, pySource, cases[], complexity]
const P = [
  ['two-sum', 'Two Sum', 'Easy', ['Array', 'Hash Table'], 'Given an array of integers `nums` and an integer `target`, return the indices of the two numbers such that they add up to `target`. Return the indices in ascending order. You may assume each input has exactly one solution and you may not use the same element twice.',
    [['nums = [2, 7, 11, 15], target = 9', '[0, 1]', 'Because nums[0] + nums[1] = 2 + 7 = 9.']], ['2 ≤ nums.length ≤ 10⁴', '−10⁹ ≤ nums[i] ≤ 10⁹', '−10⁹ ≤ target ≤ 10⁹', 'Exactly one solution exists.'],
    'twoSum', [['nums', 'int[]'], ['target', 'int']], 'int[]',
    `function twoSum(nums, target) { const m = new Map(); for (let i = 0; i < nums.length; i++) { const j = m.get(target - nums[i]); if (j !== undefined) return [j, i]; m.set(nums[i], i); } return []; }`,
    `def two_sum(nums, target):\n    seen = {}\n    for i, n in enumerate(nums):\n        if target - n in seen:\n            return [seen[target - n], i]\n        seen[n] = i\n    return []`,
    [[[2, 7, 11, 15], 9], [[3, 2, 4], 6], [[3, 3], 6], [[1, 5, 3, 7, 9], 12], [[-1, -2, -3, -4, -5], -8], [[0, 4, 3, 0], 0]], ['O(n)', 'O(n)']],
  ['valid-parentheses', 'Valid Parentheses', 'Easy', ['Stack', 'String'], 'Given a string `s` containing just the characters `(`, `)`, `{`, `}`, `[` and `]`, determine if the input string is valid. Brackets must close in the correct order and every close bracket must have a matching open bracket.',
    [['s = "()[]{}"', 'true', 'Every bracket is closed in order.'], ['s = "(]"', 'false', 'Mismatched types.']], ['1 ≤ s.length ≤ 10⁴', 's consists only of bracket characters'],
    'isValid', [['s', 'string']], 'boolean',
    `function isValid(s) { const st = []; const p = {')':'(', ']':'[', '}':'{'}; for (const c of s) { if (p[c]) { if (st.pop() !== p[c]) return false; } else st.push(c); } return st.length === 0; }`,
    `def is_valid(s):\n    stack, pairs = [], {')': '(', ']': '[', '}': '{'}\n    for ch in s:\n        if ch in pairs:\n            if not stack or stack.pop() != pairs[ch]:\n                return False\n        else:\n            stack.append(ch)\n    return not stack`,
    [['()'], ['()[]{}'], ['(]'], ['([)]'], ['{[]}'], ['(((())))'], ['(('], ['']], ['O(n)', 'O(n)']],
  ['reverse-string', 'Reverse String', 'Easy', ['String', 'Two Pointers'], 'Write a function that reverses a string and returns the reversed string.', [['s = "hello"', '"olleh"', 'Characters are reversed.']], ['0 ≤ s.length ≤ 10⁵'],
    'reverseString', [['s', 'string']], 'string', `function reverseString(s) { return s.split('').reverse().join(''); }`, `def reverse_string(s):\n    return s[::-1]`,
    [['hello'], ['Hannah'], [''], ['a'], ['AI Career Accelerator']], ['O(n)', 'O(n)']],
  ['valid-palindrome', 'Valid Palindrome', 'Easy', ['String', 'Two Pointers'], 'A phrase is a palindrome if, after converting all uppercase letters to lowercase and removing all non-alphanumeric characters, it reads the same forward and backward. Given a string `s`, return `true` if it is a palindrome.',
    [['s = "A man, a plan, a canal: Panama"', 'true', 'After cleaning: "amanaplanacanalpanama".']], ['1 ≤ s.length ≤ 2·10⁵'],
    'isPalindrome', [['s', 'string']], 'boolean', `function isPalindrome(s) { const t = s.toLowerCase().replace(/[^a-z0-9]/g, ''); let i = 0, j = t.length - 1; while (i < j) { if (t[i++] !== t[j--]) return false; } return true; }`,
    `def is_palindrome(s):\n    t = [c.lower() for c in s if c.isalnum()]\n    return t == t[::-1]`,
    [['A man, a plan, a canal: Panama'], ['race a car'], [' '], ['0P'], ['No lemon, no melon']], ['O(n)', 'O(n)']],
  ['fizz-buzz', 'Fizz Buzz', 'Easy', ['Math', 'String'], 'Given an integer `n`, return an array of strings where for each i from 1 to n: "FizzBuzz" if i is divisible by 3 and 5, "Fizz" if by 3, "Buzz" if by 5, otherwise the number as a string.',
    [['n = 5', '["1","2","Fizz","4","Buzz"]', '3 → Fizz, 5 → Buzz.']], ['1 ≤ n ≤ 10⁴'],
    'fizzBuzz', [['n', 'int']], 'string[]', `function fizzBuzz(n) { const r = []; for (let i = 1; i <= n; i++) r.push(i % 15 === 0 ? 'FizzBuzz' : i % 3 === 0 ? 'Fizz' : i % 5 === 0 ? 'Buzz' : String(i)); return r; }`,
    `def fizz_buzz(n):\n    out = []\n    for i in range(1, n + 1):\n        out.append('FizzBuzz' if i % 15 == 0 else 'Fizz' if i % 3 == 0 else 'Buzz' if i % 5 == 0 else str(i))\n    return out`,
    [[1], [3], [5], [15], [20]], ['O(n)', 'O(n)']],
  ['maximum-subarray', 'Maximum Subarray', 'Medium', ['Array', 'Dynamic Programming'], 'Given an integer array `nums`, find the contiguous subarray (containing at least one number) with the largest sum and return its sum.',
    [['nums = [-2,1,-3,4,-1,2,1,-5,4]', '6', 'The subarray [4,-1,2,1] has the largest sum 6.']], ['1 ≤ nums.length ≤ 10⁵', '−10⁴ ≤ nums[i] ≤ 10⁴'],
    'maxSubArray', [['nums', 'int[]']], 'int', `function maxSubArray(nums) { let best = nums[0], cur = nums[0]; for (let i = 1; i < nums.length; i++) { cur = Math.max(nums[i], cur + nums[i]); best = Math.max(best, cur); } return best; }`,
    `def max_sub_array(nums):\n    best = cur = nums[0]\n    for n in nums[1:]:\n        cur = max(n, cur + n)\n        best = max(best, cur)\n    return best`,
    [[[-2, 1, -3, 4, -1, 2, 1, -5, 4]], [[1]], [[5, 4, -1, 7, 8]], [[-3, -1, -2]], [[0, 0, 0]]], ['O(n)', 'O(1)']],
  ['merge-intervals', 'Merge Intervals', 'Medium', ['Array', 'Sorting'], 'Given an array of `intervals` where intervals[i] = [start, end], merge all overlapping intervals and return the non-overlapping intervals sorted by start.',
    [['intervals = [[1,3],[2,6],[8,10],[15,18]]', '[[1,6],[8,10],[15,18]]', '[1,3] and [2,6] overlap, so merge into [1,6].']], ['1 ≤ intervals.length ≤ 10⁴', '0 ≤ start ≤ end ≤ 10⁴'],
    'mergeIntervals', [['intervals', 'int[][]']], 'int[][]', `function mergeIntervals(iv) { iv = iv.map(x => [...x]).sort((a, b) => a[0] - b[0]); const out = []; for (const x of iv) { if (out.length && x[0] <= out[out.length - 1][1]) out[out.length - 1][1] = Math.max(out[out.length - 1][1], x[1]); else out.push(x); } return out; }`,
    `def merge_intervals(intervals):\n    out = []\n    for s, e in sorted(intervals):\n        if out and s <= out[-1][1]:\n            out[-1][1] = max(out[-1][1], e)\n        else:\n            out.append([s, e])\n    return out`,
    [[[[1, 3], [2, 6], [8, 10], [15, 18]]], [[[1, 4], [4, 5]]], [[[1, 4], [0, 4]]], [[[1, 4], [2, 3]]], [[[5, 6]]]], ['O(n log n)', 'O(n)']],
  ['best-time-to-buy-sell-stock', 'Best Time to Buy and Sell Stock', 'Easy', ['Array', 'Greedy'], 'You are given an array `prices` where prices[i] is the price of a stock on day i. Return the maximum profit from one buy and one later sell. If no profit is possible, return 0.',
    [['prices = [7,1,5,3,6,4]', '5', 'Buy at 1, sell at 6.']], ['1 ≤ prices.length ≤ 10⁵', '0 ≤ prices[i] ≤ 10⁴'],
    'maxProfit', [['prices', 'int[]']], 'int', `function maxProfit(p) { let min = Infinity, best = 0; for (const x of p) { min = Math.min(min, x); best = Math.max(best, x - min); } return best; }`,
    `def max_profit(prices):\n    low, best = float('inf'), 0\n    for p in prices:\n        low = min(low, p)\n        best = max(best, p - low)\n    return best`,
    [[[7, 1, 5, 3, 6, 4]], [[7, 6, 4, 3, 1]], [[1, 2]], [[2, 4, 1]], [[3, 3, 3]]], ['O(n)', 'O(1)']],
  ['contains-duplicate', 'Contains Duplicate', 'Easy', ['Array', 'Hash Table'], 'Given an integer array `nums`, return `true` if any value appears at least twice, and `false` if every element is distinct.',
    [['nums = [1,2,3,1]', 'true', '1 appears twice.']], ['1 ≤ nums.length ≤ 10⁵'],
    'containsDuplicate', [['nums', 'int[]']], 'boolean', `function containsDuplicate(n) { return new Set(n).size !== n.length; }`, `def contains_duplicate(nums):\n    return len(set(nums)) != len(nums)`,
    [[[1, 2, 3, 1]], [[1, 2, 3, 4]], [[1, 1, 1, 3, 3, 4, 3, 2, 4, 2]], [[7]], [[-1, -1]]], ['O(n)', 'O(n)']],
  ['valid-anagram', 'Valid Anagram', 'Easy', ['String', 'Hash Table'], 'Given two strings `s` and `t`, return `true` if `t` is an anagram of `s`, and `false` otherwise.',
    [['s = "anagram", t = "nagaram"', 'true', 'Same letters, same counts.']], ['1 ≤ s.length, t.length ≤ 5·10⁴'],
    'isAnagram', [['s', 'string'], ['t', 'string']], 'boolean', `function isAnagram(s, t) { return s.length === t.length && [...s].sort().join('') === [...t].sort().join(''); }`, `def is_anagram(s, t):\n    return sorted(s) == sorted(t)`,
    [['anagram', 'nagaram'], ['rat', 'car'], ['a', 'a'], ['ab', 'a'], ['listen', 'silent']], ['O(n log n)', 'O(n)']],
  ['longest-substring-without-repeating', 'Longest Substring Without Repeating Characters', 'Medium', ['String', 'Sliding Window'], 'Given a string `s`, find the length of the longest substring without repeating characters.',
    [['s = "abcabcbb"', '3', 'The answer is "abc", length 3.']], ['0 ≤ s.length ≤ 5·10⁴'],
    'lengthOfLongestSubstring', [['s', 'string']], 'int', `function lengthOfLongestSubstring(s) { const m = new Map(); let l = 0, best = 0; for (let r = 0; r < s.length; r++) { if (m.has(s[r]) && m.get(s[r]) >= l) l = m.get(s[r]) + 1; m.set(s[r], r); best = Math.max(best, r - l + 1); } return best; }`,
    `def length_of_longest_substring(s):\n    seen, left, best = {}, 0, 0\n    for r, ch in enumerate(s):\n        if ch in seen and seen[ch] >= left:\n            left = seen[ch] + 1\n        seen[ch] = r\n        best = max(best, r - left + 1)\n    return best`,
    [['abcabcbb'], ['bbbbb'], ['pwwkew'], [''], ['dvdf']], ['O(n)', 'O(min(n, m))']],
  ['binary-search', 'Binary Search', 'Easy', ['Array', 'Binary Search'], 'Given a sorted (ascending) array of integers `nums` and an integer `target`, return the index of `target` if it exists, otherwise return -1. You must write an algorithm with O(log n) runtime complexity.',
    [['nums = [-1,0,3,5,9,12], target = 9', '4', '9 exists at index 4.']], ['1 ≤ nums.length ≤ 10⁴', 'All values are unique and sorted ascending.'],
    'binarySearch', [['nums', 'int[]'], ['target', 'int']], 'int', `function binarySearch(nums, t) { let l = 0, r = nums.length - 1; while (l <= r) { const m = (l + r) >> 1; if (nums[m] === t) return m; if (nums[m] < t) l = m + 1; else r = m - 1; } return -1; }`,
    `def binary_search(nums, target):\n    lo, hi = 0, len(nums) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if nums[mid] == target:\n            return mid\n        if nums[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1`,
    [[[-1, 0, 3, 5, 9, 12], 9], [[-1, 0, 3, 5, 9, 12], 2], [[5], 5], [[1, 3, 5, 7], 1], [[1, 3, 5, 7], 7]], ['O(log n)', 'O(1)']],
  ['climbing-stairs', 'Climbing Stairs', 'Easy', ['Dynamic Programming', 'Math'], 'You are climbing a staircase with `n` steps. Each time you can climb 1 or 2 steps. In how many distinct ways can you reach the top?',
    [['n = 3', '3', '1+1+1, 1+2, 2+1.']], ['1 ≤ n ≤ 45'],
    'climbStairs', [['n', 'int']], 'int', `function climbStairs(n) { let a = 1, b = 1; for (let i = 2; i <= n; i++) [a, b] = [b, a + b]; return b; }`, `def climb_stairs(n):\n    a, b = 1, 1\n    for _ in range(2, n + 1):\n        a, b = b, a + b\n    return b`,
    [[1], [2], [3], [5], [10], [30]], ['O(n)', 'O(1)']],
  ['product-of-array-except-self', 'Product of Array Except Self', 'Medium', ['Array', 'Prefix Sum'], 'Given an integer array `nums`, return an array `answer` such that answer[i] equals the product of all elements of nums except nums[i]. Solve without using division in O(n).',
    [['nums = [1,2,3,4]', '[24,12,8,6]', 'Each output is the product of all other elements.']], ['2 ≤ nums.length ≤ 10⁵', '−30 ≤ nums[i] ≤ 30'],
    'productExceptSelf', [['nums', 'int[]']], 'int[]', `function productExceptSelf(a) { const n = a.length, r = new Array(n).fill(1); let p = 1; for (let i = 0; i < n; i++) { r[i] = p; p *= a[i]; } p = 1; for (let i = n - 1; i >= 0; i--) { r[i] *= p; p *= a[i]; } return r.map(x => x === 0 ? 0 : x); }`,
    `def product_except_self(nums):\n    n = len(nums)\n    res = [1] * n\n    p = 1\n    for i in range(n):\n        res[i] = p\n        p *= nums[i]\n    p = 1\n    for i in range(n - 1, -1, -1):\n        res[i] *= p\n        p *= nums[i]\n    return res`,
    [[[1, 2, 3, 4]], [[-1, 1, 0, -3, 3]], [[2, 3]], [[1, 1, 1]], [[5, 0, 2]]], ['O(n)', 'O(1) extra']],
  ['group-anagrams', 'Group Anagrams', 'Medium', ['String', 'Hash Table', 'Sorting'], 'Given an array of strings `strs`, group the anagrams together. Return the groups with the words inside each group sorted alphabetically, and the groups sorted by their first word.',
    [['strs = ["eat","tea","tan","ate","nat","bat"]', '[["ate","eat","tea"],["bat"],["nat","tan"]]', 'Words with the same letters are grouped.']], ['1 ≤ strs.length ≤ 10⁴'],
    'groupAnagrams', [['strs', 'string[]']], 'string[][]', `function groupAnagrams(strs) { const m = new Map(); for (const s of strs) { const k = [...s].sort().join(''); if (!m.has(k)) m.set(k, []); m.get(k).push(s); } return [...m.values()].map(g => g.sort()).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0); }`,
    `def group_anagrams(strs):\n    groups = {}\n    for s in strs:\n        groups.setdefault(''.join(sorted(s)), []).append(s)\n    return sorted(sorted(g) for g in groups.values())`,
    [[['eat', 'tea', 'tan', 'ate', 'nat', 'bat']], [['']], [['a']], [['abc', 'bca', 'xyz', 'zyx', 'cab']]], ['O(n·k log k)', 'O(n·k)']],
  ['rotate-array', 'Rotate Array', 'Medium', ['Array', 'Two Pointers'], 'Given an integer array `nums` and a non-negative integer `k`, return the array rotated to the right by `k` steps.',
    [['nums = [1,2,3,4,5,6,7], k = 3', '[5,6,7,1,2,3,4]', 'Rotate right 3 times.']], ['1 ≤ nums.length ≤ 10⁵', '0 ≤ k ≤ 10⁵'],
    'rotateArray', [['nums', 'int[]'], ['k', 'int']], 'int[]', `function rotateArray(a, k) { const n = a.length; k %= n; return [...a.slice(n - k), ...a.slice(0, n - k)]; }`, `def rotate_array(nums, k):\n    n = len(nums)\n    k %= n\n    return nums[n - k:] + nums[:n - k]`,
    [[[1, 2, 3, 4, 5, 6, 7], 3], [[-1, -100, 3, 99], 2], [[1], 5], [[1, 2], 0], [[1, 2, 3], 3]], ['O(n)', 'O(n)']],
  ['move-zeroes', 'Move Zeroes', 'Easy', ['Array', 'Two Pointers'], 'Given an integer array `nums`, return an array with all 0s moved to the end while maintaining the relative order of the non-zero elements.',
    [['nums = [0,1,0,3,12]', '[1,3,12,0,0]', 'Zeros move to the end.']], ['1 ≤ nums.length ≤ 10⁴'],
    'moveZeroes', [['nums', 'int[]']], 'int[]', `function moveZeroes(a) { const nz = a.filter(x => x !== 0); return [...nz, ...new Array(a.length - nz.length).fill(0)]; }`, `def move_zeroes(nums):\n    nz = [x for x in nums if x != 0]\n    return nz + [0] * (len(nums) - len(nz))`,
    [[[0, 1, 0, 3, 12]], [[0]], [[1, 2, 3]], [[0, 0, 1]], [[4, 0, 5, 0, 6]]], ['O(n)', 'O(n)']],
  ['majority-element', 'Majority Element', 'Easy', ['Array', 'Hash Table'], 'Given an array `nums` of size n, return the majority element — the element that appears more than ⌊n / 2⌋ times. You may assume it always exists.',
    [['nums = [2,2,1,1,1,2,2]', '2', '2 appears 4 times out of 7.']], ['1 ≤ n ≤ 5·10⁴'],
    'majorityElement', [['nums', 'int[]']], 'int', `function majorityElement(a) { let c = 0, cand = null; for (const x of a) { if (c === 0) cand = x; c += x === cand ? 1 : -1; } return cand; }`, `def majority_element(nums):\n    count, cand = 0, None\n    for x in nums:\n        if count == 0:\n            cand = x\n        count += 1 if x == cand else -1\n    return cand`,
    [[[3, 2, 3]], [[2, 2, 1, 1, 1, 2, 2]], [[1]], [[5, 5, 5, 1, 2]], [[6, 6, 6, 7, 7]]], ['O(n)', 'O(1)']],
  ['missing-number', 'Missing Number', 'Easy', ['Array', 'Math'], 'Given an array `nums` containing n distinct numbers in the range [0, n], return the only number in the range that is missing from the array.',
    [['nums = [3,0,1]', '2', 'n = 3, so the range is [0,3]; 2 is missing.']], ['1 ≤ n ≤ 10⁴'],
    'missingNumber', [['nums', 'int[]']], 'int', `function missingNumber(a) { const n = a.length; return (n * (n + 1)) / 2 - a.reduce((s, x) => s + x, 0); }`, `def missing_number(nums):\n    n = len(nums)\n    return n * (n + 1) // 2 - sum(nums)`,
    [[[3, 0, 1]], [[0, 1]], [[9, 6, 4, 2, 3, 5, 7, 0, 1]], [[0]], [[1]]], ['O(n)', 'O(1)']],
  ['first-unique-character', 'First Unique Character in a String', 'Easy', ['String', 'Hash Table'], 'Given a string `s`, find the first non-repeating character and return its index. If it does not exist, return -1.',
    [['s = "leetcode"', '0', '"l" is the first unique character.']], ['1 ≤ s.length ≤ 10⁵'],
    'firstUniqChar', [['s', 'string']], 'int', `function firstUniqChar(s) { const c = {}; for (const ch of s) c[ch] = (c[ch] || 0) + 1; for (let i = 0; i < s.length; i++) if (c[s[i]] === 1) return i; return -1; }`, `def first_uniq_char(s):\n    from collections import Counter\n    c = Counter(s)\n    for i, ch in enumerate(s):\n        if c[ch] == 1:\n            return i\n    return -1`,
    [['leetcode'], ['loveleetcode'], ['aabb'], ['z'], ['abcabcd']], ['O(n)', 'O(1)']],
  ['roman-to-integer', 'Roman to Integer', 'Easy', ['String', 'Math'], 'Convert a Roman numeral string `s` to an integer. Symbols: I=1, V=5, X=10, L=50, C=100, D=500, M=1000. A smaller value before a larger value is subtracted (e.g. IV = 4).',
    [['s = "MCMXCIV"', '1994', 'M=1000, CM=900, XC=90, IV=4.']], ['1 ≤ s.length ≤ 15', 's is a valid Roman numeral in range [1, 3999]'],
    'romanToInt', [['s', 'string']], 'int', `function romanToInt(s) { const v = {I:1,V:5,X:10,L:50,C:100,D:500,M:1000}; let t = 0; for (let i = 0; i < s.length; i++) { const a = v[s[i]], b = v[s[i+1]] || 0; t += a < b ? -a : a; } return t; }`, `def roman_to_int(s):\n    v = {'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100, 'D': 500, 'M': 1000}\n    total = 0\n    for i, ch in enumerate(s):\n        nxt = v[s[i + 1]] if i + 1 < len(s) else 0\n        total += -v[ch] if v[ch] < nxt else v[ch]\n    return total`,
    [['III'], ['LVIII'], ['MCMXCIV'], ['IV'], ['IX']], ['O(n)', 'O(1)']],
  ['longest-common-prefix', 'Longest Common Prefix', 'Easy', ['String'], 'Write a function to find the longest common prefix string amongst an array of strings. If there is no common prefix, return an empty string.',
    [['strs = ["flower","flow","flight"]', '"fl"', 'Common prefix is "fl".']], ['1 ≤ strs.length ≤ 200'],
    'longestCommonPrefix', [['strs', 'string[]']], 'string', `function longestCommonPrefix(strs) { let p = strs[0]; for (const s of strs) while (!s.startsWith(p)) p = p.slice(0, -1); return p; }`, `def longest_common_prefix(strs):\n    p = strs[0]\n    for s in strs:\n        while not s.startswith(p):\n            p = p[:-1]\n    return p`,
    [[['flower', 'flow', 'flight']], [['dog', 'racecar', 'car']], [['a']], [['ab', 'ab', 'ab']], [['interview', 'internet', 'internal']]], ['O(S)', 'O(1)']],
  ['count-primes', 'Count Primes', 'Medium', ['Math', 'Sieve'], 'Given an integer `n`, return the number of prime numbers that are strictly less than `n`.',
    [['n = 10', '4', 'Primes below 10: 2, 3, 5, 7.']], ['0 ≤ n ≤ 5·10⁶'],
    'countPrimes', [['n', 'int']], 'int', `function countPrimes(n) { if (n < 3) return 0; const s = new Uint8Array(n); let c = 0; for (let i = 2; i < n; i++) { if (!s[i]) { c++; for (let j = i * i; j < n; j += i) s[j] = 1; } } return c; }`, `def count_primes(n):\n    if n < 3:\n        return 0\n    sieve = [True] * n\n    sieve[0] = sieve[1] = False\n    for i in range(2, int(n ** 0.5) + 1):\n        if sieve[i]:\n            sieve[i * i:n:i] = [False] * len(range(i * i, n, i))\n    return sum(sieve)`,
    [[10], [0], [1], [2], [100], [1000]], ['O(n log log n)', 'O(n)']],
  ['house-robber', 'House Robber', 'Medium', ['Dynamic Programming'], 'You are a robber planning to rob houses along a street. Each house has some money; adjacent houses have linked alarms. Return the maximum amount you can rob without robbing two adjacent houses.',
    [['nums = [2,7,9,3,1]', '12', 'Rob houses 1, 3 and 5: 2 + 9 + 1 = 12.']], ['1 ≤ nums.length ≤ 100', '0 ≤ nums[i] ≤ 400'],
    'rob', [['nums', 'int[]']], 'int', `function rob(a) { let p = 0, c = 0; for (const x of a) [p, c] = [c, Math.max(c, p + x)]; return c; }`, `def rob(nums):\n    prev = cur = 0\n    for x in nums:\n        prev, cur = cur, max(cur, prev + x)\n    return cur`,
    [[[1, 2, 3, 1]], [[2, 7, 9, 3, 1]], [[5]], [[2, 1, 1, 2]], [[0, 0]]], ['O(n)', 'O(1)']],
  ['coin-change', 'Coin Change', 'Medium', ['Dynamic Programming'], 'Given an array `coins` of coin denominations and an integer `amount`, return the fewest number of coins needed to make up that amount. If it cannot be made, return -1. You have an infinite supply of each coin.',
    [['coins = [1,2,5], amount = 11', '3', '11 = 5 + 5 + 1.']], ['1 ≤ coins.length ≤ 12', '0 ≤ amount ≤ 10⁴'],
    'coinChange', [['coins', 'int[]'], ['amount', 'int']], 'int', `function coinChange(coins, amount) { const dp = new Array(amount + 1).fill(Infinity); dp[0] = 0; for (let a = 1; a <= amount; a++) for (const c of coins) if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1); return dp[amount] === Infinity ? -1 : dp[amount]; }`,
    `def coin_change(coins, amount):\n    dp = [float('inf')] * (amount + 1)\n    dp[0] = 0\n    for a in range(1, amount + 1):\n        for c in coins:\n            if c <= a:\n                dp[a] = min(dp[a], dp[a - c] + 1)\n    return -1 if dp[amount] == float('inf') else dp[amount]`,
    [[[1, 2, 5], 11], [[2], 3], [[1], 0], [[1, 3, 4], 6], [[5, 10], 20]], ['O(amount × coins)', 'O(amount)']],
  ['number-of-islands', 'Number of Islands', 'Medium', ['Graph', 'DFS', 'Matrix'], 'Given an m × n 2D binary grid where 1 represents land and 0 represents water, return the number of islands. An island is surrounded by water and formed by connecting adjacent lands horizontally or vertically.',
    [['grid = [[1,1,0],[0,1,0],[0,0,1]]', '2', 'Two separate land masses.']], ['1 ≤ m, n ≤ 300'],
    'numIslands', [['grid', 'int[][]']], 'int', `function numIslands(g) { const grid = g.map(r => [...r]); let c = 0; const dfs = (i, j) => { if (i < 0 || j < 0 || i >= grid.length || j >= grid[0].length || grid[i][j] !== 1) return; grid[i][j] = 0; dfs(i+1,j); dfs(i-1,j); dfs(i,j+1); dfs(i,j-1); }; for (let i = 0; i < grid.length; i++) for (let j = 0; j < grid[0].length; j++) if (grid[i][j] === 1) { c++; dfs(i, j); } return c; }`,
    `def num_islands(grid):\n    grid = [row[:] for row in grid]\n    def dfs(i, j):\n        if i < 0 or j < 0 or i >= len(grid) or j >= len(grid[0]) or grid[i][j] != 1:\n            return\n        grid[i][j] = 0\n        dfs(i + 1, j); dfs(i - 1, j); dfs(i, j + 1); dfs(i, j - 1)\n    count = 0\n    for i in range(len(grid)):\n        for j in range(len(grid[0])):\n            if grid[i][j] == 1:\n                count += 1\n                dfs(i, j)\n    return count`,
    [[[[1, 1, 0], [0, 1, 0], [0, 0, 1]]], [[[1, 1, 1, 1, 0], [1, 1, 0, 1, 0], [1, 1, 0, 0, 0], [0, 0, 0, 0, 0]]], [[[0]]], [[[1, 0, 1], [0, 1, 0], [1, 0, 1]]]], ['O(m·n)', 'O(m·n)']],
  ['top-k-frequent', 'Top K Frequent Elements', 'Medium', ['Hash Table', 'Heap', 'Sorting'], 'Given an integer array `nums` and an integer `k`, return the `k` most frequent elements. Order the result by frequency (highest first); break ties by smaller value first.',
    [['nums = [1,1,1,2,2,3], k = 2', '[1,2]', '1 appears 3 times and 2 appears twice.']], ['1 ≤ nums.length ≤ 10⁵', 'k is in [1, number of unique elements]'],
    'topKFrequent', [['nums', 'int[]'], ['k', 'int']], 'int[]', `function topKFrequent(nums, k) { const m = new Map(); for (const x of nums) m.set(x, (m.get(x) || 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, k).map(e => e[0]); }`,
    `def top_k_frequent(nums, k):\n    from collections import Counter\n    c = Counter(nums)\n    return [v for v, _ in sorted(c.items(), key=lambda x: (-x[1], x[0]))[:k]]`,
    [[[1, 1, 1, 2, 2, 3], 2], [[1], 1], [[4, 4, 5, 5, 6], 2], [[-1, -1, 2, 2, 2, 3], 1]], ['O(n log n)', 'O(n)']],
  ['merge-sorted-arrays', 'Merge Two Sorted Arrays', 'Easy', ['Array', 'Two Pointers'], 'Given two sorted integer arrays `a` and `b`, return a single sorted array containing all elements of both.',
    [['a = [1,3,5], b = [2,4,6]', '[1,2,3,4,5,6]', 'Interleave in sorted order.']], ['0 ≤ a.length, b.length ≤ 10⁴'],
    'mergeSortedArrays', [['a', 'int[]'], ['b', 'int[]']], 'int[]', `function mergeSortedArrays(a, b) { const r = []; let i = 0, j = 0; while (i < a.length && j < b.length) r.push(a[i] <= b[j] ? a[i++] : b[j++]); return r.concat(a.slice(i), b.slice(j)); }`,
    `def merge_sorted_arrays(a, b):\n    i = j = 0\n    out = []\n    while i < len(a) and j < len(b):\n        if a[i] <= b[j]:\n            out.append(a[i]); i += 1\n        else:\n            out.append(b[j]); j += 1\n    return out + a[i:] + b[j:]`,
    [[[1, 3, 5], [2, 4, 6]], [[], [1]], [[1, 2], []], [[1, 1], [1, 1]], [[-5, 0, 9], [-6, 2, 10]]], ['O(n + m)', 'O(n + m)']],
  ['single-number', 'Single Number', 'Easy', ['Bit Manipulation'], 'Given a non-empty array of integers `nums`, every element appears twice except for one. Find that single one. Your solution should use constant extra space.',
    [['nums = [4,1,2,1,2]', '4', '4 appears once.']], ['1 ≤ nums.length ≤ 3·10⁴'],
    'singleNumber', [['nums', 'int[]']], 'int', `function singleNumber(a) { return a.reduce((x, y) => x ^ y, 0); }`, `def single_number(nums):\n    r = 0\n    for n in nums:\n        r ^= n\n    return r`,
    [[[2, 2, 1]], [[4, 1, 2, 1, 2]], [[1]], [[7, 3, 7]], [[-1, 5, 5]]], ['O(n)', 'O(1)']],
  ['power-of-two', 'Power of Two', 'Easy', ['Math', 'Bit Manipulation'], 'Given an integer `n`, return `true` if it is a power of two. Otherwise return `false`.',
    [['n = 16', 'true', '2⁴ = 16.']], ['−2³¹ ≤ n ≤ 2³¹ − 1'],
    'isPowerOfTwo', [['n', 'int']], 'boolean', `function isPowerOfTwo(n) { return n > 0 && (n & (n - 1)) === 0; }`, `def is_power_of_two(n):\n    return n > 0 and (n & (n - 1)) == 0`,
    [[1], [16], [3], [0], [-8], [1024]], ['O(1)', 'O(1)']],
  ['nth-fibonacci', 'Nth Fibonacci Number', 'Easy', ['Math', 'Dynamic Programming'], 'The Fibonacci sequence starts F(0)=0, F(1)=1 and F(n)=F(n−1)+F(n−2). Given `n`, return F(n).',
    [['n = 6', '8', '0,1,1,2,3,5,8.']], ['0 ≤ n ≤ 40'],
    'fib', [['n', 'int']], 'int', `function fib(n) { let a = 0, b = 1; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a; }`, `def fib(n):\n    a, b = 0, 1\n    for _ in range(n):\n        a, b = b, a + b\n    return a`,
    [[0], [1], [2], [6], [10], [30]], ['O(n)', 'O(1)']],
  ['container-with-most-water', 'Container With Most Water', 'Medium', ['Array', 'Two Pointers', 'Greedy'], 'You are given an integer array `height` of length n representing vertical lines. Find two lines that together with the x-axis form a container holding the most water, and return that maximum area.',
    [['height = [1,8,6,2,5,4,8,3,7]', '49', 'Lines at index 1 and 8 give area 7 × 7 = 49.']], ['2 ≤ n ≤ 10⁵'],
    'maxArea', [['height', 'int[]']], 'int', `function maxArea(h) { let l = 0, r = h.length - 1, best = 0; while (l < r) { best = Math.max(best, Math.min(h[l], h[r]) * (r - l)); if (h[l] < h[r]) l++; else r--; } return best; }`,
    `def max_area(height):\n    l, r, best = 0, len(height) - 1, 0\n    while l < r:\n        best = max(best, min(height[l], height[r]) * (r - l))\n        if height[l] < height[r]:\n            l += 1\n        else:\n            r -= 1\n    return best`,
    [[[1, 8, 6, 2, 5, 4, 8, 3, 7]], [[1, 1]], [[4, 3, 2, 1, 4]], [[1, 2, 1]]], ['O(n)', 'O(1)']],
];

const jsType = { 'int[]': 'number[]', int: 'number', string: 'string', 'string[]': 'string[]', boolean: 'boolean', 'int[][]': 'number[][]', 'string[][]': 'string[][]' };
const javaType = { 'int[]': 'int[]', int: 'int', string: 'String', 'string[]': 'String[]', boolean: 'boolean', 'int[][]': 'int[][]', 'string[][]': 'List<List<String>>' };
const cppType = { 'int[]': 'vector<int>&', int: 'int', string: 'string', 'string[]': 'vector<string>&', boolean: 'bool', 'int[][]': 'vector<vector<int>>&', 'string[][]': 'vector<vector<string>>' };
const cppRet = { 'int[]': 'vector<int>', int: 'int', string: 'string', 'string[]': 'vector<string>', boolean: 'bool', 'int[][]': 'vector<vector<int>>', 'string[][]': 'vector<vector<string>>' };
function fmtJs(src) {
  let out = '', ind = 0, paren = 0, quote = null;
  const nl = () => { out = out.replace(/ +$/, '') + '\n' + '  '.repeat(Math.max(ind, 0)); };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quote) { out += c; if (c === quote && src[i - 1] !== '\\') quote = null; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; out += c; continue; }
    if (c === '(' || c === '[') paren++;
    if (c === ')' || c === ']') paren--;
    if (c === '{' && paren === 0) { out += '{'; ind++; nl(); i += src[i + 1] === ' ' ? 1 : 0; continue; }
    if (c === '}' && paren === 0) { ind--; nl(); out += '}'; if (src[i + 1] === ' ' && /^(else|catch|finally)/.test(src.slice(i + 2))) { /* else/catch */ out += ' '; i++; } else if (i + 1 < src.length && src[i + 1] !== ';' && src[i + 1] !== ')') { nl(); i += src[i + 1] === ' ' ? 1 : 0; } continue; }
    if (c === ';' && paren === 0) { out += ';'; nl(); i += src[i + 1] === ' ' ? 1 : 0; continue; }
    out += c;
  }
  return out.replace(/\n\s*\n/g, '\n').trim() + '\n';
}
const snake = (s) => s.replace(/([A-Z])/g, '_$1').toLowerCase();

function starters(fn, params, ret, title) {
  const names = params.map((p) => p[0]);
  return {
    javascript: `/**\n * ${title}\n${params.map(([n, t]) => ` * @param {${jsType[t]}} ${n}`).join('\n')}\n * @return {${jsType[ret]}}\n */\nfunction ${fn}(${names.join(', ')}) {\n  // Write your code here\n\n}\n`,
    python: `def ${snake(fn)}(${names.join(', ')}):\n    """\n    ${title}\n    Args:\n${params.map(([n, t]) => `        ${n} (${jsType[t]}): input`).join('\n')}\n    Returns:\n        ${jsType[ret]}: result\n    """\n    # Write your code here\n    pass\n`,
    java: `import java.util.*;\n\nclass Solution {\n    public ${javaType[ret]} ${fn}(${params.map(([n, t]) => `${javaType[t]} ${n}`).join(', ')}) {\n        // Write your code here\n\n    }\n}\n`,
    cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nclass Solution {\npublic:\n    ${cppRet[ret]} ${fn}(${params.map(([n, t]) => `${cppType[t]} ${n}`).join(', ')}) {\n        // Write your code here\n\n    }\n};\n`,
  };
}

const ROLE_MAP = (topics, diff) => {
  const roles = ['Software Engineer'];
  if (topics.some((t) => ['Array', 'Hash Table', 'String', 'Math'].includes(t))) roles.push('Backend Developer', 'Full Stack Developer');
  if (topics.some((t) => ['Array', 'String', 'Hash Table'].includes(t))) roles.push('Frontend Developer');
  if (topics.some((t) => ['Dynamic Programming', 'Math', 'Array'].includes(t)) && diff !== 'Hard') roles.push('Data Analyst', 'Data Scientist');
  return [...new Set(roles)];
};

export function buildCoding() {
  const problems = [];
  const testCases = [];
  P.forEach((p, i) => {
    const [slugId, title, difficulty, topics, description, examples, constraints, fn, params, ret, jsSrc, pySrc, cases, [tc, sc]] = p;
    const id = `cp_${pad(i + 1)}`;
    // eslint-disable-next-line no-new-func
    const impl = new Function(`${jsSrc}\nreturn ${fn};`)();
    cases.forEach((args, k) => {
      const expected = impl(...JSON.parse(JSON.stringify(args)));
      testCases.push({
        id: `tc_${pad(testCases.length + 1, 4)}`,
        problemId: id,
        label: `Case ${k + 1}`,
        input: args,
        inputDisplay: args.map((a) => JSON.stringify(a)).join(', '),
        expected,
        hidden: k >= 3,
      });
    });
    problems.push({
      id,
      slug: slugId,
      title,
      difficulty,
      topics,
      roles: ROLE_MAP(topics, difficulty),
      description,
      examples: examples.map(([input, output, explanation]) => ({ input, output, explanation })),
      constraints,
      functionName: fn,
      pythonName: snake(fn),
      params: params.map(([name, type]) => ({ name, type })),
      returnType: ret,
      starterCode: starters(fn, params, ret, title),
      solution: { javascript: fmtJs(jsSrc), python: pySrc, explanation: `${title}: optimal approach runs in ${tc} time and ${sc} space.`, timeComplexity: tc, spaceComplexity: sc },
      timeLimitMin: difficulty === 'Easy' ? 15 : 25,
      hints: ['Start with a brute-force approach, then look for repeated work you can avoid.', 'Think about which data structure gives O(1) lookups for this problem.'],
    });
  });
  return { problems, testCases };
}
