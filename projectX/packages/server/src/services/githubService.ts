import axios from 'axios'

interface GitHubFile {
  path: string
  content: string
}

// File extensions to include when importing code
const CODE_EXTENSIONS = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs',
  '.py', '.java', '.go', '.rs', '.rb', '.php',
  '.c', '.cpp', '.h', '.hpp', '.cs',
  '.html', '.css', '.scss', '.less',
  '.json', '.yaml', '.yml', '.toml',
  '.md', '.txt', '.env.example',
  '.sh', '.bash', '.zsh',
  '.sql', '.graphql', '.gql',
  '.vue', '.svelte', '.astro',
])

// Directories/files to skip
const IGNORED_PATHS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next',
  'coverage', '.cache', '__pycache__', '.venv',
  'vendor', 'target', '.idea', '.vscode',
  'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock',
])

export class GitHubService {
  private client = axios.create({
    baseURL: 'https://api.github.com',
    headers: {
      Accept: 'application/vnd.github.v3+json',
    },
  })

  private parseRepoUrl(repoUrl: string): { owner: string; repo: string } {
    const match = repoUrl.match(/github\.com\/([^/]+)\/([^/\s?#]+)/)
    if (!match) {
      throw new Error('Invalid GitHub URL')
    }
    return { owner: match[1], repo: match[2].replace(/\.git$/, '') }
  }

  async getRepositoryInfo(repoUrl: string) {
    const { owner, repo } = this.parseRepoUrl(repoUrl)

    try {
      const response = await this.client.get(`/repos/${owner}/${repo}`)
      return response.data
    } catch (error) {
      throw new Error('Failed to fetch repository information')
    }
  }

  async getFileContent(repoUrl: string, filePath: string, branch = 'main') {
    const { owner, repo } = this.parseRepoUrl(repoUrl)

    try {
      const response = await this.client.get(
        `/repos/${owner}/${repo}/contents/${filePath}`,
        { params: { ref: branch } }
      )

      if (response.data.encoding === 'base64') {
        return Buffer.from(response.data.content, 'base64').toString('utf-8')
      }

      return response.data.content
    } catch (error) {
      throw new Error('Failed to fetch file content')
    }
  }

  /**
   * Fetch all code files from a repository and return them as a
   * concatenated string with file path headers.
   */
  async getRepositoryCode(repoUrl: string, branch?: string): Promise<string> {
    const { owner, repo } = this.parseRepoUrl(repoUrl)

    // Determine default branch if not specified
    if (!branch) {
      try {
        const repoInfo = await this.client.get(`/repos/${owner}/${repo}`)
        branch = repoInfo.data.default_branch || 'main'
      } catch {
        branch = 'main'
      }
    }

    // Get the full file tree
    const treeResponse = await this.client.get(
      `/repos/${owner}/${repo}/git/trees/${branch}`,
      { params: { recursive: '1' } }
    ).catch(() => {
      throw new Error('Failed to fetch repository tree. Check the URL and ensure the repo is public.')
    })

    const tree = treeResponse.data.tree as Array<{
      path: string
      type: string
      size?: number
    }>

    // Filter to code files only
    const codeFiles = tree.filter((item) => {
      if (item.type !== 'blob') return false
      if ((item.size || 0) > 100_000) return false // skip files > 100KB

      // Skip ignored directories
      const parts = item.path.split('/')
      if (parts.some((p) => IGNORED_PATHS.has(p))) return false

      // Check file extension
      const ext = '.' + item.path.split('.').pop()?.toLowerCase()
      return CODE_EXTENSIONS.has(ext)
    })

    // Limit to 50 files to avoid rate limits and massive payloads
    const filesToFetch = codeFiles.slice(0, 50)

    // Fetch file contents in parallel (batches of 10)
    const files: GitHubFile[] = []
    for (let i = 0; i < filesToFetch.length; i += 10) {
      const batch = filesToFetch.slice(i, i + 10)
      const results = await Promise.allSettled(
        batch.map(async (file) => {
          const response = await this.client.get(
            `/repos/${owner}/${repo}/contents/${file.path}`,
            { params: { ref: branch } }
          )
          const content =
            response.data.encoding === 'base64'
              ? Buffer.from(response.data.content, 'base64').toString('utf-8')
              : response.data.content
          return { path: file.path, content }
        })
      )
      for (const result of results) {
        if (result.status === 'fulfilled') {
          files.push(result.value)
        }
      }
    }

    if (files.length === 0) {
      throw new Error('No code files found in this repository')
    }

    // Concatenate files with headers
    return files
      .map((f) => `// === ${f.path} ===\n${f.content}`)
      .join('\n\n')
  }
}

export const githubService = new GitHubService()

