"use client"

import { useRouter } from "next/navigation"
import { useState, useMemo, useEffect } from "react"
import JSZip from "jszip"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ArrowLeft, Search, FileText, Image, File, Filter, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Download } from "lucide-react"

interface FileData {
  id: number
  name: string
  type: string
  size: string
  sizeBytes: number
  dateModified: string
  investor: string
  iconType: string
  icon: React.ReactNode
}

type SortField = 'name' | 'type' | 'size' | 'dateModified' | 'investor'
type SortDirection = 'asc' | 'desc'

const ITEMS_PER_PAGE = 6

const getIcon = (iconType: string) => {
  switch (iconType) {
    case 'FileText':
      return <FileText className="h-4 w-4" />
    case 'Image':
      return <Image className="h-4 w-4" />
    case 'File':
    default:
      return <File className="h-4 w-4" />
  }
}

export default function FilesPage() {
  const router = useRouter()
  const [files, setFiles] = useState<FileData[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [dateFilter, setDateFilter] = useState("all")
  const [sortField, setSortField] = useState<SortField>('name')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedFiles, setSelectedFiles] = useState<Set<number>>(new Set())

  // Load CSV data
  useEffect(() => {
    const loadFiles = async () => {
      try {
        const response = await fetch('/files-data.csv')
        const csvText = await response.text()
        
        const lines = csvText.trim().split('\n')
        const headers = lines[0].split(',')
        
        const parsedFiles: FileData[] = lines.slice(1).map(line => {
          const values = line.split(',')
          return {
            id: parseInt(values[0]),
            name: values[1],
            type: values[2],
            size: values[3],
            sizeBytes: parseInt(values[4]),
            dateModified: values[5],
            investor: values[6] || '',
            iconType: values[7],
            icon: getIcon(values[7])
          }
        })
        
        setFiles(parsedFiles)
      } catch (error) {
        console.error('Error loading files:', error)
      } finally {
        setLoading(false)
      }
    }

    loadFiles()
  }, [])

  const handleDownload = (file: FileData) => {
    // Simple file content without manifest-style metadata
    const content = `This is dummy content for: ${file.name}

File Portal Download System - Demo Content
This file would normally contain the actual file data.
For demonstration purposes, this is a text representation.

Generated on: ${new Date().toLocaleString()}`
    
    // Create blob and download with original filename
    const blob = new Blob([content], { type: 'text/plain' })
    const url = window.URL.createObjectURL(blob)
    
    // Use the original filename but with .txt extension for safety
    const safeName = file.name.replace(/[^a-z0-9.-]/gi, '_')
    const filename = safeName.includes('.') 
      ? safeName.replace(/\.[^.]+$/, '.txt')
      : `${safeName}.txt`
    
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    
    // Cleanup
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  }

  const handleBulkDownload = async () => {
    const selectedFileData = files.filter(file => selectedFiles.has(file.id))
    
    if (selectedFileData.length === 0) return

    // If only 1 file selected, download it as a single file (no ZIP)
    if (selectedFileData.length === 1) {
      handleDownload(selectedFileData[0])
      return
    }

    // For multiple files, create a ZIP
    const zip = new JSZip()
    
    // Add each selected file to the zip
    selectedFileData.forEach(file => {
      const content = `File: ${file.name}
Type: ${file.type}
Size: ${file.size}
Modified: ${file.dateModified}
Investor: ${file.investor || 'N/A'}

Generated on: ${new Date().toLocaleString()}

=== File Content ===
This is dummy content for: ${file.name}

File Portal Download System - Demo Content
This file would normally contain the actual file data.
For demonstration purposes, this is a text representation.`

      // Use original filename but ensure it's safe for zip
      const safeName = file.name.replace(/[^a-z0-9.-]/gi, '_')
      const filename = safeName.includes('.') 
        ? safeName.replace(/\.[^.]+$/, '.txt')
        : `${safeName}.txt`
      
      zip.file(filename, content)
    })
    
    // Add a manifest file
    const manifest = `Bulk Download Manifest
Generated: ${new Date().toLocaleString()}
Total Files: ${selectedFileData.length}

Files included:
${selectedFileData.map(file => `- ${file.name} (${file.size}) - ${file.investor || 'No investor'}`).join('\n')}

Note: All files have been converted to .txt format for demonstration purposes.
In a real system, these would be the original file formats.`
    
    zip.file('MANIFEST.txt', manifest)
    
    try {
      // Generate the zip file
      const zipBlob = await zip.generateAsync({ type: 'blob' })
      
      // Create download link
      const url = window.URL.createObjectURL(zipBlob)
      const link = document.createElement('a')
      link.href = url
      link.download = `bulk_download_${selectedFileData.length}_files.zip`
      document.body.appendChild(link)
      link.click()
      
      // Cleanup
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error creating zip file:', error)
      alert('Error creating zip file. Please try again.')
    }
  }

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
    setCurrentPage(1) // Reset to first page when sorting
  }

  const handleSelectFile = (fileId: number) => {
    const newSelected = new Set(selectedFiles)
    if (newSelected.has(fileId)) {
      newSelected.delete(fileId)
    } else {
      newSelected.add(fileId)
    }
    setSelectedFiles(newSelected)
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const allCurrentPageIds = new Set(paginatedFiles.map(file => file.id))
      setSelectedFiles(new Set([...selectedFiles, ...allCurrentPageIds]))
    } else {
      const currentPageIds = new Set(paginatedFiles.map(file => file.id))
      const newSelected = new Set([...selectedFiles].filter(id => !currentPageIds.has(id)))
      setSelectedFiles(newSelected)
    }
  }

  // Filter, sort, and paginate files
  const { paginatedFiles, totalPages, totalFilteredFiles } = useMemo(() => {
    let filtered = files

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(file =>
        file.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        file.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
        file.investor.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Apply date filter
    if (dateFilter !== "all") {
      const now = new Date()
      const filterDate = new Date()
      
      switch (dateFilter) {
        case "last7days":
          filterDate.setDate(now.getDate() - 7)
          break
        case "last30days":
          filterDate.setDate(now.getDate() - 30)
          break
        case "last90days":
          filterDate.setDate(now.getDate() - 90)
          break
      }
      
      filtered = filtered.filter(file => {
        const fileDate = new Date(file.dateModified)
        return fileDate >= filterDate
      })
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: string | number
      let bValue: string | number

      switch (sortField) {
        case 'name':
          aValue = a.name.toLowerCase()
          bValue = b.name.toLowerCase()
          break
        case 'type':
          aValue = a.type.toLowerCase()
          bValue = b.type.toLowerCase()
          break
        case 'size':
          aValue = a.sizeBytes
          bValue = b.sizeBytes
          break
        case 'dateModified':
          aValue = new Date(a.dateModified).getTime()
          bValue = new Date(b.dateModified).getTime()
          break
        case 'investor':
          aValue = a.investor.toLowerCase()
          bValue = b.investor.toLowerCase()
          break
        default:
          return 0
      }

      if (aValue < bValue) {
        return sortDirection === 'asc' ? -1 : 1
      }
      if (aValue > bValue) {
        return sortDirection === 'asc' ? 1 : -1
      }
      return 0
    })

    // Calculate pagination
    const totalFilteredFiles = filtered.length
    const totalPages = Math.ceil(totalFilteredFiles / ITEMS_PER_PAGE)
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE
    const endIndex = startIndex + ITEMS_PER_PAGE
    const paginatedFiles = filtered.slice(startIndex, endIndex)

    return { paginatedFiles, totalPages, totalFilteredFiles }
  }, [files, searchTerm, dateFilter, sortField, sortDirection, currentPage])

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, dateFilter])

  // Check if all current page items are selected
  const allCurrentPageSelected = paginatedFiles.length > 0 && paginatedFiles.every(file => selectedFiles.has(file.id))
  const someCurrentPageSelected = paginatedFiles.some(file => selectedFiles.has(file.id))

  const SortableHeader = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <TableHead 
      className="font-semibold text-gray-700 cursor-pointer hover:bg-gray-100 transition-colors"
      onClick={() => handleSort(field)}
    >
      <div className="flex items-center gap-1 select-none">
        {children}
        <div className="flex flex-col">
          <ChevronUp 
            className={`h-3 w-3 ${
              sortField === field && sortDirection === 'asc' 
                ? 'text-blue-600' 
                : 'text-gray-400'
            }`} 
          />
          <ChevronDown 
            className={`h-3 w-3 -mt-1 ${
              sortField === field && sortDirection === 'desc' 
                ? 'text-blue-600' 
                : 'text-gray-400'
            }`} 
          />
        </div>
      </div>
    </TableHead>
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading files...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button
            variant="outline"
            onClick={() => router.push("/dashboard")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Files</h1>
            <p className="text-gray-600">Browse and manage available files</p>
          </div>
        </div>

        {/* Search, Filters, and Download */}
        <div className="mb-6 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search files, types, or investors..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-500" />
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Time</option>
              <option value="last7days">Last 7 Days</option>
              <option value="last30days">Last 30 Days</option>
              <option value="last90days">Last 90 Days</option>
            </select>
          </div>
          <Button
            onClick={handleBulkDownload}
            disabled={selectedFiles.size === 0}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Download ZIP ({selectedFiles.size})
          </Button>
        </div>

        {/* Files Table */}
        <Card className="shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex justify-between items-center">
              <CardTitle className="text-xl">Available Files</CardTitle>
              <div className="text-sm text-gray-500">
                Showing {paginatedFiles.length} of {totalFilteredFiles} files
                {totalFilteredFiles !== files.length && ` (${files.length} total)`}
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50/80">
                    <TableHead className="w-12">
                      <input
                        type="checkbox"
                        checked={allCurrentPageSelected}
                        ref={(el) => {
                          if (el) el.indeterminate = someCurrentPageSelected && !allCurrentPageSelected
                        }}
                        onChange={(e) => handleSelectAll(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </TableHead>
                    <SortableHeader field="name">Name</SortableHeader>
                    <SortableHeader field="type">Type</SortableHeader>
                    <SortableHeader field="size">Size</SortableHeader>
                    <SortableHeader field="dateModified">Modified</SortableHeader>
                    <SortableHeader field="investor">Investor</SortableHeader>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedFiles.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                        No files found matching your criteria
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedFiles.map((file) => (
                      <TableRow key={file.id} className="hover:bg-gray-50/50">
                        <TableCell className="py-4">
                          <input
                            type="checkbox"
                            checked={selectedFiles.has(file.id)}
                            onChange={() => handleSelectFile(file.id)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="flex items-center gap-3">
                            <div className="text-gray-500">
                              {file.icon}
                            </div>
                            <button
                              onClick={() => handleDownload(file)}
                              className="font-medium text-gray-900 hover:text-blue-600 hover:underline text-left"
                            >
                              {file.name}
                            </button>
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                            {file.type}
                          </span>
                        </TableCell>
                        <TableCell className="py-4 text-gray-600">{file.size}</TableCell>
                        <TableCell className="py-4 text-gray-600">{file.dateModified}</TableCell>
                        <TableCell className="py-4">
                          {file.investor ? (
                            <span className="text-gray-900 font-medium">{file.investor}</span>
                          ) : (
                            <span className="text-gray-400 italic">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            
            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 p-4 border-t bg-gray-50/50">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="h-8 w-8 p-0"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <Button
                      key={page}
                      variant={currentPage === page ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(page)}
                      className="h-8 w-8 p-0 text-sm"
                    >
                      {page}
                    </Button>
                  ))}
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="h-8 w-8 p-0"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
} 