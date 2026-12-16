#include "tree_sitter/parser.h"
#include <node.h>
#include "nan.h"

using namespace v8;

extern "C" const TSLanguage *tree_sitter_sql();

namespace {

NAN_METHOD(New) {}

void Init(Local<Object>, Local<Value> module, void *) {
  Local<FunctionTemplate> tpl = Nan::New<FunctionTemplate>(New);
  tpl->SetClassName(Nan::New("Language").ToLocalChecked());
  tpl->InstanceTemplate()->SetInternalFieldCount(1);

  Local<Function> constructor = Nan::GetFunction(tpl).ToLocalChecked();
  Local<Object> instance = constructor->NewInstance(Nan::GetCurrentContext()).ToLocalChecked();
  Nan::SetInternalFieldPointer(instance, 0, const_cast<TSLanguage *>(tree_sitter_sql()));

  Nan::Set(instance, Nan::New("name").ToLocalChecked(), Nan::New("sql").ToLocalChecked());
  Nan::Set(module.As<Object>(), Nan::New("exports").ToLocalChecked(), instance);
}

NODE_MODULE(tree_sitter_sql_binding, Init)

}  // namespace
